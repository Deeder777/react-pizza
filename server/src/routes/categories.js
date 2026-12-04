import { Router } from 'express';
import { pool } from '../db/pool.js';

export const categoriesRouter = Router();

// GET /api/categories — every category, for the filter pills.
categoriesRouter.get('/', async (req, res) => {
  const { rows } = await pool.query('SELECT id, name FROM categories ORDER BY id');
  res.json(rows);
});
