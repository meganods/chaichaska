const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { uploadDir } = require('./middleware/uploadMiddleware');
const { ensureDatabaseSeeded } = require('./utils/seedDb');
const publicRoutes = require('./routes/publicRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use((req, res, next) => {
  const host = req.get('host');
  const proto = req.get('x-forwarded-proto') || req.protocol;
  const sameOrigin = host ? `${proto}://${host}` : '';

  return cors({
    origin(origin, callback) {
      if (
        !origin ||
        origin === sameOrigin ||
        env.corsOrigin.includes('*') ||
        env.corsOrigin.includes(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS policy.`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })(req, res, next);
});

if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.use('/uploads', express.static(uploadDir));

app.use('/api', apiLimiter);
app.use('/api', async (req, res, next) => {
  try {
    if (env.nodeEnv !== 'test') {
      await ensureDatabaseSeeded();
    }
    return next();
  } catch (err) {
    return next(err);
  }
});
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
