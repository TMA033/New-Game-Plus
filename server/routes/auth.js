import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { verifyToken } from '../middleware/authMiddleware.js';


const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts. Please try again later.'
  }
});


router.post('/register', authLimiter, async (req, res) => {
  const { username, email, password } = req.body ?? {};

  if (
    typeof username !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !username.trim() ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      message: 'All fields are required.'
    });
  }

  const sanitizedUsername = username.trim();
  const sanitizedEmail = email.trim().toLowerCase();

  if (!/^[a-zA-Z0-9_]{3,50}$/.test(sanitizedUsername)) {
    return res.status(400).json({
      message: 'Username must be 3–50 characters and contain only letters, numbers, and underscores.'
    });
  }

  if (sanitizedEmail.length > 255 ||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sanitizedEmail)) {
    return res.status(400).json({
      message: 'Please enter a valid email address.'
    });
  }

  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({
      message: 'Password must be at least 8 characters and no more than 72 bytes.'
    });
  }

  try {
    const result = await pool.query(
      'SELECT username, email FROM users WHERE username = $1 OR email = $2',
      [sanitizedUsername, sanitizedEmail]
    );

    if (result.rows.length > 0) {
      const usernameExists = result.rows.some((user) => user.username === sanitizedUsername);
      const emailExists = result.rows.some((user) => user.email === sanitizedEmail);

      if (usernameExists && emailExists) {
        return res.status(409).json({
          message: 'Username and Email are already taken.'
        });
      }

      if (usernameExists) {
        return res.status(409).json({
          message: 'Username is already taken.'
        });
      }

      if (emailExists) {
        return res.status(409).json({
          message: 'Email is already taken.'
        });
      }
    }

    const hashedPassword  = await bcrypt.hash(password, 12);

    const newUser = await pool.query(
      `INSERT INTO users (username, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING user_id, username, email, created_at
      `, [sanitizedUsername, sanitizedEmail, hashedPassword]
    );


    const token = generateJWTToken(newUser.rows[0]);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 14 * 24 * 60 * 60 * 1000
    })


    return res.status(201).json({
      message: 'Account created successfully',
      user: newUser.rows[0]
    })
  } catch (error) {
    console.error('Registration error', error);

    if (error.code === '23505') {
      if (error.constraint === 'users_username_key') {
        return res.status(409).json({
          message: 'Username is already taken.'
        });
      }

      if (error.constraint === 'users_email_key') {
        return res.status(409).json({
          message: 'Email is already taken.'
        });
      }

      return res.status(409).json({
        message: 'An account with those details already exists.'
      });
    }

    return res.status(500).json({
      message: 'An unexpected error occurred.'
    });
  }
});



router.post('/login', authLimiter, async (req, res) => {
  const { identifier, password } = req.body ?? {};
  if (
    typeof identifier !== 'string' ||
    typeof password !== 'string' ||
    !identifier.trim() ||
    !password
  ) {
    return res.status(400).json({
      message: 'Invalid username/email or password.'
    });
  }

  const normalizedIdentifier = identifier.trim();

  try {
    const result = await pool.query(
      `SELECT user_id, username, email, password_hash FROM users
       WHERE username = $1 OR email = $2
      `, [normalizedIdentifier, normalizedIdentifier.toLowerCase()]
    )

    if (result.rowCount === 0) {
      return res.status(401).json({
        message: 'Invalid username/email or password.'
      });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid username/email or password.'
      })
    }

    const token = generateJWTToken(user);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 14 * 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
      message: 'Login successful',
      user: {
        user_id: user.user_id,
        username: user.username,
        email: user.email
      }
    })
  } catch (error) {
    console.error('Login Error', error);

    return res.status(500).json({
      message: 'An unexpected error occurred.'
    })
  }
});


router.post('/logout', (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  });

  return res.status(200).json({
    message: 'Logged out successfully.'
  });
});


// /me is an endpoint that tells frontend which user is currently authenticated.
router.get('/me', verifyToken, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  
  try {
    const userId = req.user.user_id;

    const result = await pool.query('SELECT user_id, username, email, created_at FROM users WHERE user_id = $1', [userId]);

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: 'User not found.'
      });
    }

    const user = result.rows[0];

    return res.status(200).json({
      user: {
        user_id: user.user_id,
        username: user.username,
        email: user.email,
        created_at: user.created_at
      }
    });
  } catch (error) {
    console.error('Authentication check error:', error);

    return res.status(500).json({
      message: 'An unexpected error occured.'
    });
  }
});


function generateJWTToken(user) {
  return jwt.sign(
    {user_id: user.user_id},
    process.env.JWT_SECRET,
    { expiresIn: '14d' }
  )
}

export default router;