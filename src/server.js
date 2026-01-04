require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const logger = require('./utils/logger');

const productRoutes = require('./routes/products');
const cacheRoutes = require('./routes/cache');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    query: req.query,
    headers: {
      'x-cache-strategy': req.headers['x-cache-strategy'],
      'x-consistency-model': req.headers['x-consistency-model'],
    },
  });
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'distributed-cache-simulator',
  });
});

// API Routes
app.use('/api/products', productRoutes);
app.use('/api/cache', cacheRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Distributed Cache Layer Simulator API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      products: '/api/products',
      cache: '/api/cache',
    },
    documentation: 'See README.md for API documentation',
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error',
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.info('Cache strategies available: write-through, write-behind, write-around, cache-aside');
  logger.info('Consistency models available: strong, eventual, read-through');
});

module.exports = app;

