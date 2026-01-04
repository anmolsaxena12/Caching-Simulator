const db = require('../config/database');
const CacheService = require('./cacheService');
const logger = require('../utils/logger');

class ProductService {
  constructor(cacheStrategy = 'write-through', consistencyModel = 'strong') {
    this.cache = new CacheService(cacheStrategy, consistencyModel);
    this.cachePrefix = 'product';
  }

  getCacheKey(id) {
    return this.cache.getCacheKey(this.cachePrefix, id);
  }

  /**
   * Get product by ID with caching
   */
  async getProductById(id) {
    const cacheKey = this.getCacheKey(id);
    const startTime = Date.now();

    try {
      let product;

      switch (this.cache.consistency) {
        case 'read-through':
          product = await this.cache.readThrough(cacheKey, () => this.fetchFromDB(id));
          break;
        case 'strong':
        case 'eventual':
        default:
          // Cache-Aside pattern
          product = await this.cache.cacheAside(
            cacheKey,
            () => this.fetchFromDB(id)
          );
          break;
      }

      return product;
    } catch (error) {
      logger.error(`Error getting product ${id}:`, error);
      throw error;
    }
  }

  /**
   * Get all products with optional filtering
   */
  async getProducts(filters = {}) {
    const { category, limit = 100, offset = 0 } = filters;
    const cacheKey = this.cache.getCacheKey('products', `list:${category || 'all'}:${limit}:${offset}`);

    try {
      let products = await this.cache.get(cacheKey);
      
      if (!products) {
        products = await this.fetchProductsFromDB(filters);
        if (products && products.length > 0) {
          await this.cache.set(cacheKey, products, 300); // 5 min TTL for lists
        }
      }

      return products || [];
    } catch (error) {
      logger.error('Error getting products:', error);
      throw error;
    }
  }

  /**
   * Create product with cache strategy
   */
  async createProduct(productData) {
    const startTime = Date.now();

    try {
      let result;
      const dbWriteFn = async () => {
        const query = `
          INSERT INTO products (name, description, price, stock, category)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING *
        `;
        const values = [
          productData.name,
          productData.description,
          productData.price,
          productData.stock || 0,
          productData.category,
        ];
        const res = await db.query(query, values);
        return res.rows[0];
      };

      switch (this.cache.strategy) {
        case 'write-through':
          result = await this.cache.writeThrough(
            this.getCacheKey('new'),
            productData,
            dbWriteFn
          );
          // Invalidate product list cache
          await this.cache.invalidatePattern(`${this.cachePrefix}:list:*`);
          break;

        case 'write-behind':
          result = await this.cache.writeBehind(
            this.getCacheKey('new'),
            productData,
            dbWriteFn
          );
          await this.cache.invalidatePattern(`${this.cachePrefix}:list:*`);
          break;

        case 'write-around':
          result = await this.cache.writeAround(
            this.getCacheKey('new'),
            productData,
            dbWriteFn
          );
          await this.cache.invalidatePattern(`${this.cachePrefix}:list:*`);
          break;

        case 'cache-aside':
        default:
          result = await this.cache.cacheAside(
            this.getCacheKey('new'),
            null,
            dbWriteFn,
            productData
          );
          await this.cache.invalidatePattern(`${this.cachePrefix}:list:*`);
          break;
      }

      // Set cache for the new product
      if (result && result.id) {
        await this.cache.set(this.getCacheKey(result.id), result);
      }

      return result;
    } catch (error) {
      logger.error('Error creating product:', error);
      throw error;
    }
  }

  /**
   * Update product with cache invalidation
   */
  async updateProduct(id, productData) {
    try {
      const query = `
        UPDATE products
        SET name = COALESCE($1, name),
            description = COALESCE($2, description),
            price = COALESCE($3, price),
            stock = COALESCE($4, stock),
            category = COALESCE($5, category),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $6
        RETURNING *
      `;
      const values = [
        productData.name,
        productData.description,
        productData.price,
        productData.stock,
        productData.category,
        id,
      ];

      const res = await db.query(query, values);
      const updatedProduct = res.rows[0];

      if (updatedProduct) {
        // Invalidate cache
        await this.cache.delete(this.getCacheKey(id));
        await this.cache.invalidatePattern(`${this.cachePrefix}:list:*`);
        
        // Update cache based on strategy
        if (this.cache.strategy === 'write-through' || this.cache.strategy === 'write-behind') {
          await this.cache.set(this.getCacheKey(id), updatedProduct);
        }
      }

      return updatedProduct;
    } catch (error) {
      logger.error(`Error updating product ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete product
   */
  async deleteProduct(id) {
    try {
      const query = 'DELETE FROM products WHERE id = $1 RETURNING *';
      const res = await db.query(query, [id]);

      if (res.rows[0]) {
        await this.cache.delete(this.getCacheKey(id));
        await this.cache.invalidatePattern(`${this.cachePrefix}:list:*`);
      }

      return res.rows[0];
    } catch (error) {
      logger.error(`Error deleting product ${id}:`, error);
      throw error;
    }
  }

  /**
   * Fetch product from database
   */
  async fetchFromDB(id) {
    const query = 'SELECT * FROM products WHERE id = $1';
    const res = await db.query(query, [id]);
    return res.rows[0] || null;
  }

  /**
   * Fetch products from database
   */
  async fetchProductsFromDB(filters) {
    const { category, limit = 100, offset = 0 } = filters;
    let query = 'SELECT * FROM products WHERE 1=1';
    const values = [];
    let paramCount = 0;

    if (category) {
      paramCount++;
      query += ` AND category = $${paramCount}`;
      values.push(category);
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    values.push(limit, offset);

    const res = await db.query(query, values);
    return res.rows;
  }
}

module.exports = ProductService;

