import express from 'express';
import { rows } from './db.js';

const app = express();
app.get('/health', async (req, res) => {
  await rows('SELECT 1');
  res.send('Ready');
});
app.listen(3000);
