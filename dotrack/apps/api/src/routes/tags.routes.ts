import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import db from '../config/db';

const router = Router();
router.use(authMiddleware);

// GET /tags
router.get('/', async (req, res, next) => {
  try {
    const tags = await db('tags').where({ user_id: req.user!.id }).orderBy('name');
    res.json({ success: true, data: tags });
  } catch (err) { next(err); }
});

// POST /tags
router.post('/', async (req, res, next) => {
  try {
    const { name, colour = '#6b7280' } = req.body;
    if (!name) throw Object.assign(new Error('name required'), { status: 400 });
    const count = await db('tags').where({ user_id: req.user!.id }).count('id as c').first();
    if (Number(count?.c ?? 0) >= 50) throw Object.assign(new Error('Tag limit reached (50)'), { status: 400 });
    const [tag] = await db('tags').insert({ user_id: req.user!.id, name, colour }).returning('*');
    res.status(201).json({ success: true, data: tag });
  } catch (err) { next(err); }
});

// PATCH /tags/:id
router.patch('/:id', async (req, res, next) => {
  try {
    const { name, colour } = req.body;
    const [tag] = await db('tags').where({ id: req.params.id, user_id: req.user!.id })
      .update({ ...(name && { name }), ...(colour && { colour }), updated_at: new Date() })
      .returning('*');
    if (!tag) throw Object.assign(new Error('Tag not found'), { status: 404 });
    res.json({ success: true, data: tag });
  } catch (err) { next(err); }
});

// DELETE /tags/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await db('todo_tags').where({ tag_id: req.params.id }).delete();
    await db('tags').where({ id: req.params.id, user_id: req.user!.id }).delete();
    res.json({ success: true, message: 'Tag deleted' });
  } catch (err) { next(err); }
});

export default router;
