# Usage Examples

## Testing Different Cache Strategies

### Write-Through Strategy

```bash
# Create a product with write-through strategy
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "X-Cache-Strategy: write-through" \
  -H "X-Consistency-Model: strong" \
  -d '{
    "name": "Test Product",
    "description": "Testing write-through",
    "price": 99.99,
    "stock": 100,
    "category": "Electronics"
  }'

# Read the product (should be cached)
curl http://localhost:3000/api/products/1 \
  -H "X-Cache-Strategy: write-through"
```

### Write-Behind Strategy

```bash
# Create with write-behind (async database write)
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "X-Cache-Strategy: write-behind" \
  -H "X-Consistency-Model: eventual" \
  -d '{
    "name": "Fast Product",
    "price": 49.99,
    "stock": 50,
    "category": "Clothing"
  }'
```

### Cache-Aside Strategy

```bash
# Read with cache-aside
curl http://localhost:3000/api/products/1 \
  -H "X-Cache-Strategy: cache-aside"

# Update (invalidates cache)
curl -X PUT http://localhost:3000/api/products/1 \
  -H "Content-Type: application/json" \
  -H "X-Cache-Strategy: cache-aside" \
  -d '{"price": 89.99}'
```

### Read-Through Consistency Model

```bash
# Automatic cache population on miss
curl http://localhost:3000/api/products/5 \
  -H "X-Cache-Strategy: cache-aside" \
  -H "X-Consistency-Model: read-through"
```

## Monitoring Cache Performance

### Get Cache Statistics

```bash
curl http://localhost:3000/api/cache/stats
```

### Get Application Metrics

```bash
curl http://localhost:3000/api/cache/metrics
```

### Reset Metrics

```bash
curl -X POST http://localhost:3000/api/cache/metrics/reset
```

## Cache Invalidation

### Invalidate Specific Pattern

```bash
curl -X POST http://localhost:3000/api/cache/invalidate \
  -H "Content-Type: application/json" \
  -d '{"pattern": "product:1"}'

# Invalidate all product list caches
curl -X POST http://localhost:3000/api/cache/invalidate \
  -H "Content-Type: application/json" \
  -d '{"pattern": "product:list:*"}'
```

## Load Testing Examples

### Run Full Load Test Suite

```bash
npm run load-test
```

### Custom Load Test (Node.js)

```javascript
const LoadTestRunner = require('./load-test/runner');

const runner = new LoadTestRunner('http://localhost:3000');

const scenario = {
  name: 'Custom Test',
  readRatio: 0.8,
  writeRatio: 0.2,
  duration: 30,
  rps: 50,
};

runner.runScenario(scenario, 'write-through', 'strong')
  .then(results => {
    console.log('Results:', results);
  });
```

## Performance Comparison

### Test Different Strategies

```bash
# Test 1: Write-Through
for i in {1..100}; do
  curl -s http://localhost:3000/api/products/$((RANDOM % 100 + 1)) \
    -H "X-Cache-Strategy: write-through" > /dev/null
done
curl http://localhost:3000/api/cache/metrics

# Reset and test Write-Behind
curl -X POST http://localhost:3000/api/cache/metrics/reset
for i in {1..100}; do
  curl -s http://localhost:3000/api/products/$((RANDOM % 100 + 1)) \
    -H "X-Cache-Strategy: write-behind" > /dev/null
done
curl http://localhost:3000/api/cache/metrics
```

## JavaScript/Node.js Examples

### Using the API in Node.js

```javascript
const http = require('http');

function makeRequest(path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Cache-Strategy': 'write-through',
        ...options.headers,
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    
    req.on('error', reject);
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    req.end();
  });
}

// Example usage
async function example() {
  // Create product
  const product = await makeRequest('/api/products', {
    method: 'POST',
    body: {
      name: 'Example Product',
      price: 29.99,
      category: 'Electronics',
    },
  });
  console.log('Created:', product);
  
  // Get product
  const fetched = await makeRequest(`/api/products/${product.data.id}`);
  console.log('Fetched:', fetched);
  
  // Get metrics
  const metrics = await makeRequest('/api/cache/metrics');
  console.log('Metrics:', metrics);
}

example();
```

## Python Examples

```python
import requests

BASE_URL = "http://localhost:3000"
HEADERS = {
    "X-Cache-Strategy": "write-through",
    "X-Consistency-Model": "strong"
}

# Create product
response = requests.post(
    f"{BASE_URL}/api/products",
    json={
        "name": "Python Product",
        "price": 39.99,
        "category": "Books"
    },
    headers=HEADERS
)
print("Created:", response.json())

# Get product
product_id = response.json()["data"]["id"]
response = requests.get(
    f"{BASE_URL}/api/products/{product_id}",
    headers=HEADERS
)
print("Fetched:", response.json())

# Get metrics
response = requests.get(f"{BASE_URL}/api/cache/metrics")
print("Metrics:", response.json())
```

