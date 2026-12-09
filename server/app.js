import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { notFoundHandler, errorHandler } from './middlewares/errorHandlers.js';
import { crearRetrasoPrueba } from './middlewares/retrasoPrueba.js';
import { comprobarConfigEmail } from './utils/email.js';
import authRoutes from './routes/authRoutes.js';
import exerciseRoutes from './routes/exerciseRoutes.js';
import chartRoutes from './routes/chartRoutes.js';
import workoutRoutes from './routes/workoutRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';
import progressRoutes from './routes/progressRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import estadisticasRoutes from './routes/estadisticasRoutes.js';
import importarRoutes from './routes/importarRoutes.js';
import pesoCorporalRoutes from './routes/pesoCorporalRoutes.js';
import planificadoRoutes from './routes/planificadoRoutes.js';
import lugarRoutes from './routes/lugarRoutes.js';
import carpetaRoutes from './routes/carpetaRoutes.js';

const app = express();

// Detrás de Render hay una cadena de proxies, y cada uno añade a X-Forwarded-For la IP que ve:
//   cliente → Cloudflare → red interna de Render → proxy local (::1) → Express
// Express cuenta desde el final de esa lista tantos saltos como proxies de confianza le
// digamos, y la IP siguiente es req.ip. Con 3 sale la del usuario; con 1 (lo que había)
// salía la IP interna de Render, igual para todos, y el límite de intentos (bloque 11)
// trataba a todo el mundo como uno solo. Comprobado con un endpoint temporal (DECISIONS 0038).
// Lo que mande el cliente en X-Forwarded-For queda al principio de la lista, por delante
// de su IP real, así que no puede falsificar req.ip mientras el número sea el correcto.
// Si Render cambia la cadena, la cuenta deja de cuadrar: con un salto más, req.ip sería una
// IP de Cloudflare (límites compartidos otra vez); con uno menos, sería lo que mande el
// cliente (falsificable). Se vigila en los logs de Render, donde morgan escribe req.ip
// (remote-addr), y se corrige con TRUST_PROXY sin tocar código.
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 3));

// Helmet añade cabeceras HTTP de seguridad por defecto (X-Content-Type-Options,
// X-Frame-Options, Strict-Transport-Security, etc.) sin necesidad de configurarlas
// una a una manualmente.
app.use(helmet());

// Solo en local y solo si se pide con RETRASO_PRUEBA_MS: simula el arranque en frío
// de Render para probar el aviso del cliente. Va al principio para retrasar todas las
// peticiones, igual que un servidor dormido. Ver middlewares/retrasoPrueba.js.
const retrasoPrueba = crearRetrasoPrueba();
if (retrasoPrueba) app.use(retrasoPrueba);

// Morgan registra cada petición HTTP (método, ruta, status, tiempo de respuesta).
// 'dev' es compacto y coloreado, pensado para desarrollo; en producción usamos
// 'combined' (formato Apache, más detallado) para facilitar la depuración en los
// logs del PaaS.
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// CORS configurable por variable de entorno. Acepta una lista separada por comas
// en CLIENT_ORIGINS. En desarrollo se usa localhost; en producción, la URL de Vercel.
// Sin valor por defecto a propósito: si la variable falta en producción, un fallback
// a localhost haría que el servidor arrancase "bien" pero rechazara todas las
// peticiones del frontend real por CORS. Es preferible no arrancar y ver el motivo
// en los logs, igual que ya ocurre con MONGO_URI y JWT_SECRET.
if (!process.env.CLIENT_ORIGINS) {
  throw new Error('CLIENT_ORIGINS no está definida en las variables de entorno');
}

// Variables del envío de emails (bloque 11b): ver utils/email.js.
comprobarConfigEmail();

const clientOrigins = process.env.CLIENT_ORIGINS
  .split(',')
  .map((s) => s.trim());

app.use(
  cors({
    origin: clientOrigins,
    credentials: true,
  })
);
// La importación de Strong (bloque 7b) manda el CSV dentro del JSON: hasta 5 MB de archivo, que
// con los escapes del JSON (\" y \n) ocupan algo más. Solo esa ruta acepta 6 MB; el límite real
// del archivo (5 MB, con su mensaje) lo comprueba el controlador. Va antes del express.json()
// general: el cuerpo ya leído aquí no se vuelve a leer, y el resto de la API sigue con los 100 KB
// por defecto.
app.use('/api/importar', express.json({ limit: '6mb' }));
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    message: 'Yield Fit API',
    status: 'running',
    version: '1.0.0'
  });
});

// Despertador del cliente (bloque 3): la portada lo llama al abrirse para que el
// servidor arranque mientras el usuario lee. Sin auth y sin base de datos: solo
// tiene que responder.
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/exercises', exerciseRoutes);
app.use('/api/charts', chartRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/estadisticas', estadisticasRoutes);
app.use('/api/importar', importarRoutes);
app.use('/api/peso-corporal', pesoCorporalRoutes);
app.use('/api/planificados', planificadoRoutes);
app.use('/api/lugares', lugarRoutes);
app.use('/api/carpetas', carpetaRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;