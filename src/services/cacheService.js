const redisClient = require('../config/redis');
const db = require('../config/database');
const metrics = require('../utils/metrics');
const logger = require('../utils/logger');

const CACHE_TTL = parseInt(process.env.CACHE_TTL) || 3600;
const CACHE_STRATEGIES = {
  WRITE_THROUGH: 'write-through',
  WRITE_BEHIND: 'write-behind',
  WRITE_AROUND: 'write-around',
  CACHE_ASIDE: 'cache-aside',
};

const CONSISTENCY_MODELS = {
  STRONG: 'strong',
  EVENTUAL: 'eventual',
  READ_THROUGH: 'read-through',
};

class CacheService {
  constructor(strategy = CACHE_STRATEGIES.WRITE_THROUGH, consistency = CONSISTENCY_MODELS.STRONG) {
    this.strategy = strategy;
    this.consistency = consistency;
  }

  /**
   * Generate cache key
   */
  getCacheKey(prefix, id) {
    return `${prefix}:${id}`;
  }

  /**
   * Get value from cache
   */
  async get(key) {
    try {
      const startTime = Date.now();
      const value = await redisClient.get(key);
      const responseTime = Date.now() - startTime;
      
      const cacheHit = value !== null;
      await metrics.recordOperation('GET', cacheHit, responseTime, this.strategy, this.consistency);
      
      if (value) {
        logger.debug(`Cache HIT for key: ${key}`);
        return JSON.parse(value);
      }
      
      logger.debug(`Cache MISS for key: ${key}`);
      return null;
    } catch (error) {
      logger.error(`Cache GET error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Set value in cache
   */
  async set(key, value, ttl = CACHE_TTL) {
    try {
      const startTime = Date.now();
      await redisClient.setEx(key, ttl, JSON.stringify(value));
      const responseTime = Date.now() - startTime;
      
      await metrics.recordOperation('SET', true, responseTime, this.strategy, this.consistency);
      logger.debug(`Cache SET for key: ${key}`);
      return true;
    } catch (error) {
      logger.error(`Cache SET error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Delete value from cache
   */
  async delete(key) {
    try {
      const startTime = Date.now();
      const result = await redisClient.del(key);
      const responseTime = Date.now() - startTime;
      
      await metrics.recordOperation('DELETE', result > 0, responseTime, this.strategy, this.consistency);
      logger.debug(`Cache DELETE for key: ${key}`);
      return result > 0;
    } catch (error) {
      logger.error(`Cache DELETE error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Invalidate cache by pattern
   */
  async invalidatePattern(pattern) {
    try {
      const startTime = Date.now();
      const keys = await redisClient.keys(pattern);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
      const responseTime = Date.now() - startTime;
      
      await metrics.recordOperation('INVALIDATE', true, responseTime, this.strategy, this.consistency);
      logger.info(`Invalidated ${keys.length} keys matching pattern: ${pattern}`);
      return keys.length;
    } catch (error) {
      logger.error(`Cache INVALIDATE error for pattern ${pattern}:`, error);
      return 0;
    }
  }

  /**
   * Write-Through Strategy: Write to both cache and database synchronously
   */
  async writeThrough(key, value, dbWriteFn) {
    const startTime = Date.now();
    try {
      // Write to database first
      const dbResult = await dbWriteFn();
      
      // Then write to cache
      await this.set(key, value);
      
      const responseTime = Date.now() - startTime;
      await metrics.recordOperation('WRITE_THROUGH', true, responseTime, this.strategy, this.consistency);
      
      return dbResult;
    } catch (error) {
      logger.error('Write-Through error:', error);
      throw error;
    }
  }

  /**
   * Write-Behind Strategy: Write to cache immediately, database asynchronously
   */
  async writeBehind(key, value, dbWriteFn) {
    const startTime = Date.now();
    try {
      // Write to cache immediately
      await this.set(key, value);
      
      // Write to database asynchronously (fire and forget)
      dbWriteFn().catch((error) => {
        logger.error('Write-Behind database write error:', error);
      });
      
      const responseTime = Date.now() - startTime;
      await metrics.recordOperation('WRITE_BEHIND', true, responseTime, this.strategy, this.consistency);
      
      return value;
    } catch (error) {
      logger.error('Write-Behind error:', error);
      throw error;
    }
  }

  /**
   * Write-Around Strategy: Write only to database, invalidate cache
   */
  async writeAround(key, value, dbWriteFn) {
    const startTime = Date.now();
    try {
      // Write to database
      const dbResult = await dbWriteFn();
      
      // Invalidate cache (don't write to cache)
      await this.delete(key);
      
      const responseTime = Date.now() - startTime;
      await metrics.recordOperation('WRITE_AROUND', false, responseTime, this.strategy, this.consistency);
      
      return dbResult;
    } catch (error) {
      logger.error('Write-Around error:', error);
      throw error;
    }
  }

  /**
   * Cache-Aside Strategy: Application manages cache
   */
  async cacheAside(key, dbReadFn, dbWriteFn, value = null) {
    const startTime = Date.now();
    try {
      if (value === null) {
        // Read operation
        let data = await this.get(key);
        if (data) {
          return data;
        }
        
        // Cache miss - read from database
        data = await dbReadFn();
        if (data) {
          await this.set(key, data);
        }
        return data;
      } else {
        // Write operation
        const dbResult = await dbWriteFn();
        await this.delete(key); // Invalidate cache
        return dbResult;
      }
    } catch (error) {
      logger.error('Cache-Aside error:', error);
      throw error;
    } finally {
      const responseTime = Date.now() - startTime;
      await metrics.recordOperation('CACHE_ASIDE', false, responseTime, this.strategy, this.consistency);
    }
  }

  /**
   * Read-Through Strategy: Cache automatically loads from database on miss
   */
  async readThrough(key, dbReadFn) {
    const startTime = Date.now();
    let cacheHit = false;
    try {
      let data = await this.get(key);
      cacheHit = data !== null;
      
      if (!data) {
        // Cache miss - read from database and populate cache
        data = await dbReadFn();
        if (data) {
          await this.set(key, data);
        }
      }
      
      const responseTime = Date.now() - startTime;
      await metrics.recordOperation('READ_THROUGH', cacheHit, responseTime, this.strategy, this.consistency);
      
      return data;
    } catch (error) {
      logger.error('Read-Through error:', error);
      throw error;
    }
  }

  /**
   * Get cache statistics
   */
  async getStats() {
    try {
      const info = await redisClient.info('stats');
      const memory = await redisClient.info('memory');
      const keyspace = await redisClient.info('keyspace');
      
      return {
        info: this.parseRedisInfo(info),
        memory: this.parseRedisInfo(memory),
        keyspace: this.parseRedisInfo(keyspace),
        metrics: metrics.getStats(),
      };
    } catch (error) {
      logger.error('Error getting cache stats:', error);
      // Fallback to basic metrics if Redis info fails
      return {
        metrics: metrics.getStats(),
        error: error.message,
      };
    }
  }

  parseRedisInfo(info) {
    const result = {};
    if (typeof info === 'string') {
      info.split('\r\n').forEach((line) => {
        if (line && !line.startsWith('#')) {
          const [key, value] = line.split(':');
          if (key && value) {
            result[key] = value;
          }
        }
      });
    }
    return result;
  }
}

module.exports = CacheService;
module.exports.CACHE_STRATEGIES = CACHE_STRATEGIES;
module.exports.CONSISTENCY_MODELS = CONSISTENCY_MODELS;

