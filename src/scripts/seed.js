require('dotenv').config();
const db = require('../config/database');
const logger = require('../utils/logger');

const products = [
  { name: 'Laptop Pro 15', description: 'High-performance laptop', price: 1299.99, stock: 50, category: 'Electronics' },
  { name: 'Wireless Mouse', description: 'Ergonomic wireless mouse', price: 29.99, stock: 200, category: 'Electronics' },
  { name: 'Mechanical Keyboard', description: 'RGB mechanical keyboard', price: 149.99, stock: 75, category: 'Electronics' },
  { name: '4K Monitor', description: '27-inch 4K display', price: 399.99, stock: 30, category: 'Electronics' },
  { name: 'Webcam HD', description: '1080p webcam', price: 79.99, stock: 100, category: 'Electronics' },
  { name: 'Cotton T-Shirt', description: 'Comfortable cotton t-shirt', price: 19.99, stock: 500, category: 'Clothing' },
  { name: 'Jeans Classic', description: 'Classic fit jeans', price: 49.99, stock: 300, category: 'Clothing' },
  { name: 'Running Shoes', description: 'Lightweight running shoes', price: 89.99, stock: 150, category: 'Clothing' },
  { name: 'Winter Jacket', description: 'Warm winter jacket', price: 129.99, stock: 80, category: 'Clothing' },
  { name: 'Baseball Cap', description: 'Adjustable baseball cap', price: 24.99, stock: 200, category: 'Clothing' },
  { name: 'JavaScript Guide', description: 'Complete guide to JavaScript', price: 39.99, stock: 100, category: 'Books' },
  { name: 'System Design Handbook', description: 'System design patterns', price: 49.99, stock: 75, category: 'Books' },
  { name: 'Database Fundamentals', description: 'SQL and NoSQL basics', price: 34.99, stock: 120, category: 'Books' },
  { name: 'API Design', description: 'RESTful API design guide', price: 44.99, stock: 90, category: 'Books' },
  { name: 'Cloud Architecture', description: 'Cloud computing patterns', price: 54.99, stock: 60, category: 'Books' },
  { name: 'Coffee Table', description: 'Modern coffee table', price: 199.99, stock: 40, category: 'Home' },
  { name: 'Desk Lamp', description: 'LED desk lamp', price: 34.99, stock: 150, category: 'Home' },
  { name: 'Throw Pillow', description: 'Decorative throw pillow', price: 19.99, stock: 300, category: 'Home' },
  { name: 'Wall Clock', description: 'Minimalist wall clock', price: 29.99, stock: 100, category: 'Home' },
  { name: 'Plant Pot', description: 'Ceramic plant pot', price: 14.99, stock: 250, category: 'Home' },
];

async function seedDatabase() {
  try {
    logger.info('Starting database seeding...');

    // Clear existing products
    await db.query('DELETE FROM products');

    // Insert products
    const insertQuery = `
      INSERT INTO products (name, description, price, stock, category)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `;

    for (const product of products) {
      await db.query(insertQuery, [
        product.name,
        product.description,
        product.price,
        product.stock,
        product.category,
      ]);
    }

    logger.info(`Successfully seeded ${products.length} products`);

    // Create additional products for load testing (IDs 21-100)
    const additionalProducts = [];
    const categories = ['Electronics', 'Clothing', 'Books', 'Home'];
    
    for (let i = 21; i <= 100; i++) {
      const category = categories[Math.floor(Math.random() * categories.length)];
      additionalProducts.push({
        name: `Product ${i}`,
        description: `Description for product ${i}`,
        price: (Math.random() * 500 + 10).toFixed(2),
        stock: Math.floor(Math.random() * 200),
        category,
      });
    }

    for (const product of additionalProducts) {
      await db.query(insertQuery, [
        product.name,
        product.description,
        product.price,
        product.stock,
        product.category,
      ]);
    }

    logger.info(`Successfully seeded ${additionalProducts.length} additional products for load testing`);
    logger.info('Database seeding completed!');

    process.exit(0);
  } catch (error) {
    logger.error('Error seeding database:', error);
    process.exit(1);
  }
}

seedDatabase();

