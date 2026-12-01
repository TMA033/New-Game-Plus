import express from 'express';
import { pool } from '../db.js';
import { verifyToken } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', verifyToken, async (req, res) => {
  const userId = req.user.user_id;

  try {
    const result = await pool.query(
      `SELECT * FROM backlog_items 
      WHERE user_id = $1
      ORDER BY added_at ASC;`, 
      [userId]
    );

    return res.status(200).json({
      items: result.rows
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
  const { game_id } = req.body;

  if (!Number.isInteger(game_id) || game_id <= 0) {
    return res.status(400).json({
      message: 'Game ID is invalid'
    });
  }

  try {
    const result = await pool.query(`
      INSERT INTO backlog_items (user_id, game_id)
      VALUES ($1, $2)
      RETURNING *;`,
      [userId, game_id]
    );

    return res.status(201).json({
      message: 'Game added to library.',
      item: result.rows[0]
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


export default router;