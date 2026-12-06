# NewGamePlus

**A full-stack game discovery and personal backlog manager**, built with React, Express, PostgreSQL, and the IGDB API.

**[Live Demo](https://new-game-plus-xi.vercel.app)** · **[Source Code](https://github.com/TMA033/Video-Game-Backlog)**

Explore popular games, search for titles, view trailers and screenshots, and organize a personal game library that persists across devices through authenticated accounts.

## Screenshots

| Game discovery | Game details |
| :---: | :---: |
| ![NewGamePlus homepage](public/screenshots/Main-Homepage.png) | ![Game details page](public/screenshots/Game-Details-Page.png) |

| Personal library | Random game picker |
| :---: | :---: |
| ![Backlog library](public/screenshots/Library-Page.png) | ![Random game selector](public/screenshots/Random-Game-Selector.png) |

![Game search interface](public/screenshots/Search-Page.png)

## Features

### Game discovery
- **Popular games:** Ranks popular titles using weighted IGDB popularity signals.
- **Live search:** Searches the IGDB catalog, including remakes, remasters, and other editions.
- **Game details:** Displays ratings, genres, platforms, release dates, developers, publishers, storylines, screenshots, and embedded trailers.
- **Media gallery:** Browse screenshots and video content in an interactive carousel and image viewer.
- **Release countdown:** Shows a countdown for upcoming releases.
- **Gaming events:** Browse gaming showcases and industry events from IGDB.

### Authentication and personal backlog
- **Account registration and login:** Sign in with a username or email address.
- **Password security:** Passwords are hashed using bcrypt; sessions use signed JWTs stored in HTTP-only cookies.
- **Private libraries:** Protected API endpoints associate backlog records with the authenticated user.
- **Persistent storage:** PostgreSQL stores users, cached game metadata, and each user's backlog.
- **Backlog organization:** Organize games into **Want to Play**, **Playing**, and **Completed** shelves.
- **Drag-and-drop:** Move games between shelves, with changes saved to the database.
- **Library management:** Add, remove, or update games and clear entire shelves.
- **Random game picker:** Randomly select a game from the Want to Play shelf.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, React Router 7, JavaScript, CSS3, Axios |
| Backend | Node.js, Express 5, REST APIs |
| Authentication | bcrypt, JSON Web Tokens (JWT), HTTP-only cookies |
| Database | PostgreSQL, node-postgres (`pg`) |
| External API | IGDB API v4, Twitch OAuth 2.0 client credentials |
| Build tooling | Vite 8, ESLint |
| Deployment | Vercel (frontend and Express API), Neon (PostgreSQL) |

## Architecture

```text
Browser (React + React Router)
          |
          | Same-origin /api requests
          v
    Express REST API (Vercel)
          |
          +----> IGDB API (via Twitch OAuth)
          |
          +----> Neon PostgreSQL
                 |-- users
                 |-- games (cached metadata)
                 `-- backlog_items (per-user library)
```

Express handles IGDB requests server-side so Twitch credentials are not exposed in the browser. The backend obtains and refreshes OAuth tokens, formats IGDB responses, and handles authentication and backlog operations.

Backlog endpoints use the authenticated user's ID from a verified JWT rather than accepting a user ID from the client. Database operations use parameterized SQL queries. Common game metadata is cached in the `games` table, while the `backlog_items` table links games to individual users.

For local development, Vite proxies `/api` requests to Express on port `5000`. In production, Vercel serves the built React application and routes API requests to the Express function.

## API Routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/games/popular` | Retrieve ranked popular games |
| GET | `/api/games/search?q=...` | Search the IGDB catalog |
| GET | `/api/games/:slug` | Retrieve game details and media |
| GET | `/api/events` | List gaming events |
| GET | `/api/events/:id` | Retrieve one event |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Get the currently authenticated user |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/backlog` | Retrieve the authenticated user's library |
| POST | `/api/backlog` | Add a game to the library |
| PATCH | `/api/backlog/:gameId` | Update a game's shelf/status |
| DELETE | `/api/backlog/:gameId` | Remove a game |
| DELETE | `/api/backlog/shelf/:status` | Clear a shelf |

All `/api/backlog` routes require authentication.

## Running Locally

### Prerequisites

- A current Node.js version compatible with Vite 8 (Node.js **20.19+ or 22.12+**).
- PostgreSQL with a database created for this application, or a hosted PostgreSQL database.
- A Twitch Developer application with a client ID and client secret for IGDB access.

### Setup

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/TMA033/Video-Game-Backlog.git
   cd Video-Game-Backlog
   npm install
   ```

2. Create a PostgreSQL database, then run the following SQL to set up the tables:

   ```sql
   CREATE TABLE users (
     user_id SERIAL PRIMARY KEY,
     username VARCHAR(50) UNIQUE NOT NULL,
     email VARCHAR(255) UNIQUE NOT NULL,
     password_hash TEXT NOT NULL,
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );

   CREATE TABLE games (
     game_id BIGINT PRIMARY KEY,
     title VARCHAR(255) NOT NULL,
     slug VARCHAR(255) NOT NULL,
     rating INTEGER,
     image TEXT,
     genres TEXT[] NOT NULL DEFAULT '{}',
     release_timestamp BIGINT,
     last_fetched_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
   );

   CREATE TABLE backlog_items (
     item_id SERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(user_id),
     game_id BIGINT NOT NULL REFERENCES games(game_id),
     status VARCHAR(30) NOT NULL DEFAULT 'Want to Play',
     added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     UNIQUE (user_id, game_id)
   );
   ```

3. Create a `.env` file in the project root:

   ```dotenv
   DATABASE_URL=postgresql://username:password@localhost:5432/database_name
   JWT_SECRET=replace_with_a_long_random_secret
   TWITCH_CLIENT_ID=your_twitch_client_id
   TWITCH_CLIENT_SECRET=your_twitch_client_secret
   PORT=5000
   ```

   Generate a strong local JWT secret, for example with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```

   Do **not** commit your `.env` file or real credentials.

4. Start the React development server and Express API together:

   ```bash
   npm run dev:full
   ```

   - Frontend: http://localhost:5173
   - Express API: http://localhost:5000

5. Open http://localhost:5173.

### Useful Scripts

| Command | Description |
| --- | --- |
| `npm run dev:full` | Run the frontend and backend locally |
| `npm run dev` | Run only the Vite frontend |
| `npm run start:server` | Run only the Express backend |
| `npm run build` | Generate the production frontend build |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production frontend build |

## Deployment

The application is deployed on **Vercel**, with the production database hosted on **Neon PostgreSQL**. The Vercel project uses the Vite build output and an Express API entry point in `api/index.js`. Routes are configured in `vercel.json`.

The deployment requires the following environment variables, set in the hosting provider rather than committed to source control:

- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — secret used to sign and verify JWTs
- `TWITCH_CLIENT_ID` — Twitch developer application client ID
- `TWITCH_CLIENT_SECRET` — Twitch developer application client secret

## Future Improvements

- Improve loading states and API error handling.
- Add more discovery filters, including genre and platform.
- Expand personalization and recommendations.

## Author

**Toyosi Adeniji** · [GitHub](https://github.com/TMA033)
