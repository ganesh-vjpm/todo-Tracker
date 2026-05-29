import { Router } from 'express';
import { getSubTodos, createSubTodo, updateSubTodo, deleteSubTodo, reorderSubTodos } from '../controllers/subtodo.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createSubTodoSchema, updateSubTodoSchema, reorderSubTodosSchema } from '../validators/subtodo.validator';

const router = Router();

router.use(authMiddleware);

router.get('/todo/:todoId', getSubTodos);
router.post('/', validate(createSubTodoSchema), createSubTodo);
router.patch('/:id', validate(updateSubTodoSchema), updateSubTodo);
router.delete('/:id', deleteSubTodo);
router.post('/todo/:todoId/reorder', validate(reorderSubTodosSchema), reorderSubTodos);

export default router;
