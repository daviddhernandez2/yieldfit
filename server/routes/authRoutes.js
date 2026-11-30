import express from 'express';
import {
  register,
  login,
  me,
  refresh,
  logout,
  deleteMe,
  changePassword,
  forgotPassword,
  resetPassword,
  updatePreferencias,
} from '../controllers/authController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import {
  limiteConfirmarContrasena,
  limiteLogin,
  limiteRecuperacionEmail,
  limiteRecuperacionIp,
  limiteRegistro,
  limiteRenovar,
  limiteRestablecer,
} from '../middlewares/limiteIntentos.js';

const router = express.Router();

// Límite de intentos antes del controlador (bloque 11): ver middlewares/limiteIntentos.js.
router.post('/register', limiteRegistro, register);
router.post('/login', limiteLogin, login);
router.get('/me', requireAuth, me);
// Borrar la cuenta y cambiar la contraseña (bloque 11b): piden la contraseña actual. El
// límite va tras requireAuth porque cuenta por usuario, y es el mismo para las dos.
router.delete('/me', requireAuth, limiteConfirmarContrasena, deleteMe);
router.put('/me/password', requireAuth, limiteConfirmarContrasena, changePassword);
// Preferencias de la app (bloque 5c): por ahora, cómo ver el esfuerzo por serie.
router.put('/me/preferencias', requireAuth, updatePreferencias);
// Sin requireAuth: la prueba de identidad es el token de renovación (bloque 11): en la cookie (web)
// o en el cuerpo (app, modo móvil, bloque 12a). Ninguna ruta que lo toca (registro, login,
// /refresh, /logout y cambiar la contraseña) es GET ni HEAD, los únicos métodos sin modo móvil
// (utils/transporteRenovacion.js).
// /refresh con su límite de intentos (60 por minuto y por IP), igual en la web y en la app.
router.post('/refresh', limiteRenovar, refresh);
router.post('/logout', logout);
// Recuperar la contraseña por email (bloque 11b). Públicas: quien la ha olvidado no tiene
// sesión. Primero el límite por IP, después el de email.
router.post('/forgot-password', limiteRecuperacionIp, limiteRecuperacionEmail, forgotPassword);
router.post('/reset-password', limiteRestablecer, resetPassword);

export default router;