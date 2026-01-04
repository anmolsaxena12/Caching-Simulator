const express = require('express');
const router = express.Router();
const CacheService = require('../services/cacheService');
const metrics = require('../utils/metrics');
const logger = require('../utils/logger');

// Middleware to create cache service with strategy from query params
const getCacheService = (req, res, next) => {
  const strategy = req.query.strategy || req.headers['x-cache-strategy'] || 'write-through';
  const consistency = req.query.consistency || req.headers['x-consistency-model'] || 'strong';
  
  req.cacheService = new CacheService(strategy, consistency);
  next();
};

/**
 * GET /api/cache/stats
 * Get cache statistics and metrics
 */
router.get('/stats', getCacheService, async (req, res) => {
  try {
    const stats = await req.cacheService.getStats();
    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    logger.error('Error in GET /api/cache/stats:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/cache/metrics
 * Get application metrics
 */
router.get('/metrics', (req, res) => {
  try {
    const stats = metrics.getStats();
    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    logger.error('Error in GET /api/cache/metrics:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/cache/invalidate
 * Invalidate cache by pattern
 */
router.post('/invalidate', getCacheService, async (req, res) => {
  try {
    const { pattern } = req.body;

    if (!pattern) {
      return res.status(400).json({
        success: false,
        error: 'Pattern is required',
      });
    }

    const count = await req.cacheService.invalidatePattern(pattern);
    res.json({
      success: true,
      message: `Invalidated ${count} keys`,
      count,
    });
  } catch (error) {
    logger.error('Error in POST /api/cache/invalidate:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/cache/metrics/reset
 * Reset metrics
 */
router.post('/metrics/reset', (req, res) => {
  try {
    metrics.reset();
    res.json({
      success: true,
      message: 'Metrics reset successfully',
    });
  } catch (error) {
    logger.error('Error in POST /api/cache/metrics/reset:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;

