import { Router } from 'express';
import {
  getTodos, getTodoById, createTodo, updateTodo, deleteTodo, handleOverdue,
  getTemplates, createTemplate, deleteTemplate, createFromTemplate,
} from '../controllers/todo.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { guestMiddleware } from '../middleware/guest.middleware';
import { validate } from '../middleware/validate.middleware';
import { createTodoSchema, updateTodoSchema, overdueActionSchema } from '../validators/todo.validator';

const router = Router();

router.use(guestMiddleware);

router.get('/', getTodos);
router.get('/:id', getTodoById);
router.post('/', validate(createTodoSchema), createTodo);
router.patch('/:id', authMiddleware, validate(updateTodoSchema), updateTodo);
router.delete('/:id', authMiddleware, deleteTodo);
router.post('/:id/overdue', authMiddleware, validate(overdueActionSchema), handleOverdue);

// TODO-11: Templates
router.get('/templates/all', authMiddleware, getTemplates);
router.post('/templates', authMiddleware, createTemplate);
router.delete('/templates/:id', authMiddleware, deleteTemplate);
router.post('/templates/:id/use', authMiddleware, createFromTemplate);

export default router;
