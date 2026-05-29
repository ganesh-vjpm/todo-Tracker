import { Router } from 'express';
import multer from 'multer';
import {
  signup, login, logout, logoutAll,
  forgotPassword, resetPassword, refreshToken,
  getSessions, revokeSession,
  setup2FA, verify2FA, disable2FA,
  regenerateBackupCodes, verifyBackupCode,
  uploadAvatar,
} from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { signupSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from '../validators/auth.validator';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// ─── Public ───────────────────────────────────────────────────────────────────
router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);
router.post('/refresh', refreshToken);

// AUTH-04: backup code recovery (no auth required — used when locked out of 2FA)
router.post('/recovery-code', verifyBackupCode);

// ─── Authenticated ────────────────────────────────────────────────────────────
router.use(authMiddleware);

router.post('/logout', logout);
router.post('/logout-all', logoutAll);

// Sessions (SET-13)
router.get('/sessions', getSessions);
router.delete('/sessions/:sessionId', revokeSession);

// AUTH-15: 2FA
router.post('/2fa/setup', setup2FA);
router.post('/2fa/verify', verify2FA);
router.post('/2fa/disable', disable2FA);

// AUTH-04: backup codes regeneration (requires auth)
router.post('/backup-codes/regenerate', regenerateBackupCodes);

// AUTH-08: avatar upload
router.post('/avatar', upload.single('avatar'), uploadAvatar);

export default router;
