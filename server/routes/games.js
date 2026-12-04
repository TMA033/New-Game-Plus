import express from 'express';
import { igdbRequest } from '../services/igdb.js';
import { logApiError } from '../utils/logApiError.js';
import { formatGameSummary, formatGameDetails } from '../utils/formatGame.js';

const router = express.Router();


// gets the top games
router.get('/popular', async (req, res) => {
  try {
    const query = `
      fields checksum, name, slug, rating, genres.name,
        cover.image_id, platforms.abbreviation,
        first_release_date, themes, age_ratings.rating_category;
      where game_type = 0 & hypes != null & cover != null & version_parent = null;
      sort hypes desc;
      limit 50;
    `;

    const games = await igdbRequest('games', query);
    if (!Array.isArray(games)) return res.json([]);

    const cleanGames = games.filter((game) => {
      const isAdultTheme = game.themes?.includes(42);
      const isAO = game.age_ratings?.some((ar) => ar.rating === 5);
      return !isAdultTheme && !isAO;
    });

    const formattedGames = cleanGames.map((game) => formatGameSummary(game));
    res.json(formattedGames);

  } catch (error) {
    logApiError('Popular Games Error', error);
    res.status(500).json({ error: 'Failed to fetch popular games' });
  }
});


// 2. SEARCH GAMES
router.get('/search', async (req, res) => {
  try {
    const searchTerm = req.query.q;

    if (typeof searchTerm !== 'string' || !searchTerm.trim()) {
      return res.status(400).json({
        error: 'Search query is required'
      })
    }

    const trimmedSearchTerm = searchTerm.trim();


    if(trimmedSearchTerm.length > 100) {
      return res.status(400).json({
        error: 'Search query must be 100 characters or fewer'
      })
    }

    if (/["\\]/.test(trimmedSearchTerm)) {
      return res.status(400).json({
        error: 'Search query contains unsupported characters',
      });
    }

    

    const query = `
      search "${trimmedSearchTerm}";
      fields checksum, name, slug, rating, genres.name,
        cover.image_id, first_release_date, themes,
        age_ratings.rating_category, version_parent;
      where game_type = (0, 8, 9, 4, 10) & version_parent = null;
      limit 40;
    `;

    const games = await igdbRequest('games', query);
    if (!Array.isArray(games)) return res.json([]);

    const cleanGames = games.filter((game) => {
      const isAdultTheme = game.themes?.includes(42);
      const isAO = game.age_ratings?.some((ar) => ar.rating === 5);
      return !isAdultTheme && !isAO;
    });

    const formattedGames = cleanGames.map((game) => formatGameSummary(game));
    res.json(formattedGames);

  } catch (error) {
    logApiError('Search Games Error', error);
    res.status(500).json({ error: 'Failed to search games' });
  }
});




// Get the games individual details
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    if (!/^[a-z0-9-]+$/.test(slug)) {
      return res.status(400).json({
        error: 'Invalid game slug',
      });
    }


    const query = `
      fields 
        name, 
        slug, 
        summary, 
        storyline, 
        rating, 
        rating_count, 
        first_release_date, 
        cover.url, 
        cover.image_id,
        screenshots.url, 
        screenshots.image_id,
        artworks.url,
        artworks.image_id,
        videos.video_id, 
        genres.name, 
        platforms.name, 
        platforms.abbreviation,
        involved_companies.company.name, 
        involved_companies.developer, 
        involved_companies.publisher,
        similar_games.name,
        similar_games.slug,
        similar_games.cover.url;
      where slug = "${slug}";
      limit 1;
    `;

    const games = await igdbRequest('games', query);

    if (!games || games.length === 0) {
      return res.status(404).json({error: 'Game not found'});
    }

    const game = games[0];


    let logos = [];

    try {
      const logoQuery = `
        fields image_id, alpha_channel, width, height;
        where game = ${game.id};
        limit 10;
      `;

      logos = await igdbRequest('logos', logoQuery);
    } catch (error) {
      logApiError('Game Logo Error', error);
    }

    const formattedGame = formatGameDetails(game, logos);

    res.json(formattedGame);
  } catch (error) {
    logApiError('Game Details Error', error);
    res.status(500).json({ error: 'Failed to fetch game details' });
  }
});


export default router;