const db = require('../config/database');
const logger = require('./logger');

class MetricsCollector {
  constructor() {
    this.metrics = {
      totalRequests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      totalResponseTime: 0,
      operations: {},
    };
  }

  async recordOperation(operation, cacheHit, responseTime, cacheStrategy, consistencyModel) {
    this.metrics.totalRequests++;
    if (cacheHit) {
      this.metrics.cacheHits++;
    } else {
      this.metrics.cacheMisses++;
    }
    this.metrics.totalResponseTime += responseTime;

    if (!this.metrics.operations[operation]) {
      this.metrics.operations[operation] = {
        count: 0,
        cacheHits: 0,
        cacheMisses: 0,
        totalResponseTime: 0,
      };
    }

    this.metrics.operations[operation].count++;
    if (cacheHit) {
      this.metrics.operations[operation].cacheHits++;
    } else {
      this.metrics.operations[operation].cacheMisses++;
    }
    this.metrics.operations[operation].totalResponseTime += responseTime;

    // Store in database
    try {
      await db.query(
        'INSERT INTO cache_metrics (operation, cache_hit, response_time_ms, cache_strategy, consistency_model) VALUES ($1, $2, $3, $4, $5)',
        [operation, cacheHit, responseTime, cacheStrategy, consistencyModel]
      );
    } catch (error) {
      logger.error('Failed to store metrics:', error);
    }
  }

  getStats() {
    const hitRatio = this.metrics.totalRequests > 0
      ? (this.metrics.cacheHits / this.metrics.totalRequests) * 100
      : 0;
    const avgResponseTime = this.metrics.totalRequests > 0
      ? this.metrics.totalResponseTime / this.metrics.totalRequests
      : 0;

    const operationStats = {};
    for (const [op, stats] of Object.entries(this.metrics.operations)) {
      operationStats[op] = {
        count: stats.count,
        hitRatio: stats.count > 0 ? (stats.cacheHits / stats.count) * 100 : 0,
        avgResponseTime: stats.count > 0 ? stats.totalResponseTime / stats.count : 0,
      };
    }

    return {
      totalRequests: this.metrics.totalRequests,
      cacheHits: this.metrics.cacheHits,
      cacheMisses: this.metrics.cacheMisses,
      hitRatio: hitRatio.toFixed(2),
      avgResponseTime: avgResponseTime.toFixed(2),
      operations: operationStats,
    };
  }

  reset() {
    this.metrics = {
      totalRequests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      totalResponseTime: 0,
      operations: {},
    };
  }
}

module.exports = new MetricsCollector();

