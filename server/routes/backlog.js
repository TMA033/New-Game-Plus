import express from 'express';
import { pool } from '../db.js';
import { verifyToken } from '../middleware/authMiddleware.js';
import { igdbRequest } from '../services/igdb.js';
import { formatGameSummary, formatBacklogItem } from '../utils/formatGame.js';

const router = express.Router();

router.get('/', verifyToken, async (req, res) => {
  const userId = req.user.user_id;

  try {
    const result = await pool.query(
      `SELECT
        g.game_id,
        g.title,
        g.slug,
        g.rating,
        g.image,
        g.genres,
        g.release_timestamp,
        b.status,
        b.added_at
      FROM backlog_items AS b
      INNER JOIN games AS g
        ON b.game_id = g.game_id
      WHERE b.user_id = $1
      ORDER BY b.added_at ASC;`,
      [userId]
    );

    const formattedItems = result.rows.map((item) => {
      return formatBacklogItem(item);
    });

    return res.status(200).json({
      items: formattedItems
    });
  } catch (error) {
    console.error('Backlog error:', error);

    return res.status(500).json({
      message: 'An unexpected error occurred.'
    })
  }
});

router.post('/', verifyToken, async (req, res) => {
  const userId = req.user.user_id;
  const { game_id } = req.body ?? {};

  if (!Number.isSafeInteger(game_id) || game_id <= 0) {
    return res.status(400).json({
      message: 'Game ID is invalid'
    });
  }

  try {
    // Check whether the game is already cached
    const existingGame = await pool.query(
      `SELECT game_id FROM games
       WHERE game_id = $1;`,
      [game_id]
    );

    if (existingGame.rowCount === 0) {
      const query = `
        fields name, slug, rating, genres.name,
          cover.image_id, first_release_date;
        where id = ${game_id};
        limit 1;
      `;

      const games = await igdbRequest('games', query);

      if (games.length === 0) {
        return res.status(404).json({
          message: 'Game not found.'
        });
      }

      const formattedGame = formatGameSummary(games[0]);

      // Cache the game in PostgreSQL
      await pool.query(
        `INSERT INTO games (
          game_id,
          title,
          slug,
          rating,
          image,
          genres,
          release_timestamp
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (game_id) DO NOTHING;`,
        [
          formattedGame.id,
          formattedGame.title,
          formattedGame.slug,
          formattedGame.score === 'N/A' ? null : formattedGame.score,
          formattedGame.image,
          formattedGame.genres,
          formattedGame.releaseTimestamp
        ]
      );
    }

    // Add the game to the user's backlog
    const result = await pool.query(
      `INSERT INTO backlog_items (user_id, game_id)
       VALUES ($1, $2)
       RETURNING *;`,
      [userId, game_id]
    );

    const savedGame = await pool.query(
      `SELECT
        g.game_id,
        g.title,
        g.slug,
        g.rating,
        g.image,
        g.genres,
        g.release_timestamp,
        b.status,
        b.added_at
      FROM backlog_items AS b
      INNER JOIN games AS g
        ON b.game_id = g.game_id
      WHERE b.item_id = $1;`,
      [result.rows[0].item_id]
    );

    return res.status(201).json({
      message: 'Game added to library.',
      item: formatBacklogItem(savedGame.rows[0])
    });

  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: `Game is already in user's backlog`
      });
    }

    console.error('Backlog Insertion Error', error);

    return res.status(500).json({
      message: 'An unexpected error occurred.'
    });
  }
});

router.delete('/:gameId', verifyToken, async (req, res) => {
  const userId = req.user.user_id;
  const gameId = Number(req.params.gameId);

  if (!Number.isSafeInteger(gameId) || gameId <= 0) {
    return res.status(400).json({
      message: 'Game ID is invalid'
    });
  }

  try {
    const result = await pool.query(`
      DELETE FROM backlog_items
      WHERE user_id = $1 AND game_id = $2;`,
      [userId, gameId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: `Game does not exist in this user's library`
      });
    }

    return res.status(200).json({
      message: `Game removed from library successfully.`
    });

  } catch (error) {
    console.error('Backlog Deletion Error', error);

    return res.status(500).json({
      message: 'An unexpected error occurred.'
    });
  }
});


router.patch('/:gameId', verifyToken, async (req, res) => {
  const userId = req.user.user_id;
  const gameId = Number(req.params.gameId);
  // ?? {} prevents against no body being provided
  const { status } = req.body ?? {};


  const validStatuses = [
    'Want to Play',
    'Playing',
    'Completed'
  ];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      message: 'Invalid game status'
    });
  }

  if (!Number.isSafeInteger(gameId) || gameId <= 0) {
    return res.status(400).json({
      message: 'Game ID is invalid'
    });
  }


  try {
    const result = await pool.query(
      `UPDATE backlog_items
      SET status = $1
      WHERE user_id = $2 AND game_id = $3
      RETURNING *;`,
      [status, userId, gameId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: 'No matching record was updated'
      })
    }

    return res.status(200).json({
      message: 'Game Status updated successfully',
      item: result.rows[0]
    });
  } catch (error) {
    console.error('Backlog Update Error', error);

    return res.status(500).json({
      message: 'An unexpected error occurred'
    })
  }
});


router.delete('/shelf/:status', verifyToken, async (req, res) => {
  const userId = req.user.user_id;
  const { status } = req.params;

  const validStatuses = ['Want to Play', 'Playing', 'Completed'];
  

  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      message: 'Invalid game status'
    });
  }

  try {
    const result = await pool.query(
      `DELETE FROM backlog_items
      WHERE user_id = $1 AND status = $2`,
      [userId, status]
    );

    return res.status(200).json({
      message: 'Shelf cleared successfully',
      deletedCount: result.rowCount
    });

  } catch (error) {
    console.error('Clear Shelf error:', error)

    return res.status(500).json({
      message: 'An unexpected error occurred.'
    })
  }
});


export default router;