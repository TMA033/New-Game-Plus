import app from './app.js';
import { pool } from './db.js';
import process from 'node:process';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

pool.query('SELECT NOW()')
  .then(result => {
    console.log('Database connected!');
    console.log(result.rows[0]);
  })
  .catch(error => {
    console.error('Database connection failed:', error);
  });