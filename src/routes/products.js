const express = require('express');
const router = express.Router();
const ProductService = require('../services/productService');
const logger = require('../utils/logger');

// Middleware to create product service with strategy from query params
const getProductService = (req, res, next) => {
  const strategy = req.query.strategy || req.headers['x-cache-strategy'] || 'write-through';
  const consistency = req.query.consistency || req.headers['x-consistency-model'] || 'strong';
  
  req.productService = new ProductService(strategy, consistency);
  next();
};

/**
 * GET /api/products
 * Get all products with optional filtering
 */
router.get('/', getProductService, async (req, res) => {
  try {
    const filters = {
      category: req.query.category,
      limit: parseInt(req.query.limit) || 100,
      offset: parseInt(req.query.offset) || 0,
    };

    const products = await req.productService.getProducts(filters);
    res.json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    logger.error('Error in GET /api/products:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * GET /api/products/:id
 * Get product by ID
 */
router.get('/:id', getProductService, async (req, res) => {
  try {
    const product = await req.productService.getProductById(parseInt(req.params.id));
    
    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found',
      });
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    logger.error(`Error in GET /api/products/${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * POST /api/products
 * Create a new product
 */
router.post('/', getProductService, async (req, res) => {
  try {
    const { name, description, price, stock, category } = req.body;

    if (!name || !price) {
      return res.status(400).json({
        success: false,
        error: 'Name and price are required',
      });
    }

    const product = await req.productService.createProduct({
      name,
      description,
      price: parseFloat(price),
      stock: parseInt(stock) || 0,
      category,
    });

    res.status(201).json({
      success: true,
      data: product,
    });
  } catch (error) {
    logger.error('Error in POST /api/products:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * PUT /api/products/:id
 * Update a product
 */
router.put('/:id', getProductService, async (req, res) => {
  try {
    const product = await req.productService.updateProduct(
      parseInt(req.params.id),
      req.body
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found',
      });
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    logger.error(`Error in PUT /api/products/${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

/**
 * DELETE /api/products/:id
 * Delete a product
 */
router.delete('/:id', getProductService, async (req, res) => {
  try {
    const product = await req.productService.deleteProduct(parseInt(req.params.id));

    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found',
      });
    }

    res.json({
      success: true,
      message: 'Product deleted successfully',
      data: product,
    });
  } catch (error) {
    logger.error(`Error in DELETE /api/products/${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;

