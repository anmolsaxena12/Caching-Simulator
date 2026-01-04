# Distributed Cache Layer Simulator

A comprehensive multi-tier caching system demonstrating cache invalidation strategies, consistency models, and performance trade-offs. Built with Node.js, Redis, PostgreSQL, and Docker.

## 🎯 Features

- **Multi-Tier Caching**: Redis-based caching layer with PostgreSQL persistence
- **Cache Invalidation Strategies**: Write-Through, Write-Behind, Write-Around, Cache-Aside
- **Consistency Models**: Strong, Eventual, Read-Through
- **Performance Metrics**: Real-time cache hit ratios, response times, and throughput
- **Load Testing Suite**: Comprehensive load testing with varying workload profiles
- **Educational Resource**: Demonstrates real-world backend engineering patterns

## 🏗️ Architecture

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────┐
│      Node.js API Server         │
│  ┌───────────────────────────┐  │
│  │   Cache Service Layer     │  │
│  │  - Write-Through          │  │
│  │  - Write-Behind           │  │
│  │  - Write-Around           │  │
│  │  - Cache-Aside            │  │
│  └───────────┬───────────────┘  │
└──────┬───────┴───────────┬──────┘
       │                   │
       ▼                   ▼
┌─────────────┐    ┌──────────────┐
│    Redis    │    │  PostgreSQL  │
│   (Cache)   │    │  (Database)  │
└─────────────┘    └──────────────┘
```

## 📋 Prerequisites

- Node.js 18+ 
- Docker Desktop (recommended) OR Docker CLI with Colima OR PostgreSQL & Redis installed locally
- npm or yarn

> **Need help setting up?** See [SETUP.md](SETUP.md) for installation instructions.

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd cacheSim
npm install
```

### 2. Environment Setup

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` if needed (defaults work for Docker setup).

### 3. Start Services with Docker

```bash
# Try the newer command first (Docker Compose V2)
docker compose up -d

# OR if that doesn't work, try the older command
docker-compose up -d
```

> **Note**: If you get "command not found", see [SETUP.md](SETUP.md) for Docker installation or local setup instructions.

This will start:
- PostgreSQL on port 5432
- Redis on port 6379
- Node.js application on port 3000

### 4. Seed the Database

```bash
npm run seed
```

### 5. Start the Server

```bash
npm start
# or for development with auto-reload
npm run dev
```

The API will be available at `http://localhost:3000`

## 📚 API Documentation

### Products Endpoints

#### Get All Products
```http
GET /api/products?category=Electronics&limit=10&offset=0
X-Cache-Strategy: write-through
X-Consistency-Model: strong
```

#### Get Product by ID
```http
GET /api/products/:id
X-Cache-Strategy: cache-aside
X-Consistency-Model: read-through
```

#### Create Product
```http
POST /api/products
Content-Type: application/json
X-Cache-Strategy: write-through

{
  "name": "New Product",
  "description": "Product description",
  "price": 99.99,
  "stock": 100,
  "category": "Electronics"
}
```

#### Update Product
```http
PUT /api/products/:id
Content-Type: application/json
X-Cache-Strategy: write-behind

{
  "price": 89.99,
  "stock": 90
}
```

#### Delete Product
```http
DELETE /api/products/:id
X-Cache-Strategy: write-around
```

### Cache Management Endpoints

#### Get Cache Statistics
```http
GET /api/cache/stats
```

Response includes:
- Redis statistics (hits, misses, memory usage)
- Application metrics (hit ratio, response times)
- Operation-specific metrics

#### Get Metrics
```http
GET /api/cache/metrics
```

#### Invalidate Cache
```http
POST /api/cache/invalidate
Content-Type: application/json

{
  "pattern": "product:*"
}
```

#### Reset Metrics
```http
POST /api/cache/metrics/reset
```

### Health Check
```http
GET /health
```

## 🔧 Cache Strategies

### Write-Through
- **Description**: Writes to both cache and database synchronously
- **Use Case**: When data consistency is critical
- **Trade-off**: Higher write latency, guaranteed consistency

### Write-Behind (Write-Back)
- **Description**: Writes to cache immediately, database asynchronously
- **Use Case**: High write throughput requirements
- **Trade-off**: Lower write latency, potential data loss risk

### Write-Around
- **Description**: Writes only to database, invalidates cache
- **Use Case**: When written data is rarely read immediately
- **Trade-off**: Cache stays clean, but misses on recent writes

### Cache-Aside (Lazy Loading)
- **Description**: Application manages cache explicitly
- **Use Case**: Most common pattern, flexible control
- **Trade-off**: More application logic, but full control

## 🔄 Consistency Models

### Strong Consistency
- **Description**: Cache and database are always in sync
- **Implementation**: Write-Through with synchronous operations
- **Use Case**: Financial data, critical transactions

### Eventual Consistency
- **Description**: Cache and database will sync eventually
- **Implementation**: Write-Behind with async updates
- **Use Case**: Social media feeds, analytics

### Read-Through
- **Description**: Cache automatically loads from database on miss
- **Implementation**: Transparent cache layer
- **Use Case**: Read-heavy workloads

## 🧪 Load Testing

The project includes a comprehensive load testing suite that tests different strategies and consistency models under various workload profiles.

### Run Load Tests

```bash
npm run load-test
```

### Load Test Scenarios

1. **Read Heavy**: 90% reads, 10% writes
2. **Write Heavy**: 10% reads, 90% writes  
3. **Balanced**: 70% reads, 30% writes

### Test Configuration

Edit `load-test/config.js` to customize:
- Base URL
- Request rates (RPS)
- Test duration
- Workload profiles

### Metrics Collected

- Total requests
- Success/failure rates
- Cache hit ratios
- Response times (avg, P50, P95, P99)
- Throughput

## 📊 Performance Analysis

### Understanding Cache Hit Ratios

- **High Hit Ratio (>80%)**: Cache is effective, low database load
- **Low Hit Ratio (<50%)**: Consider cache warming or TTL adjustments
- **Impact**: Each cache hit saves a database query, improving latency

### Response Time Analysis

- **Cache Hit**: Typically < 5ms
- **Cache Miss**: Depends on database query complexity (10-100ms+)
- **Write Operations**: Varies by strategy (Write-Behind fastest)

### Throughput Considerations

- **Read-Through**: Best for read-heavy workloads
- **Write-Behind**: Best for write-heavy workloads
- **Write-Through**: Balanced but higher latency

## 🐳 Docker Commands

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v

# Rebuild and restart
docker-compose up -d --build
```

## 📁 Project Structure

```
cacheSim/
├── src/
│   ├── config/
│   │   ├── database.js      # PostgreSQL connection
│   │   └── redis.js         # Redis connection
│   ├── db/
│   │   └── schema.sql       # Database schema
│   ├── routes/
│   │   ├── products.js      # Product API routes
│   │   └── cache.js         # Cache management routes
│   ├── services/
│   │   ├── cacheService.js  # Core cache service
│   │   └── productService.js # Product business logic
│   ├── utils/
│   │   ├── logger.js        # Winston logger
│   │   └── metrics.js       # Metrics collector
│   ├── scripts/
│   │   └── seed.js          # Database seeding
│   └── server.js            # Express server
├── load-test/
│   ├── config.js            # Load test configuration
│   └── runner.js            # Load test runner
├── docker-compose.yml       # Docker services
├── Dockerfile              # Node.js app container
├── package.json
└── README.md
```

## 🔍 Monitoring and Debugging

### View Cache Statistics

```bash
curl http://localhost:3000/api/cache/stats
```

### Check Redis Directly

```bash
docker exec -it cachesim-redis redis-cli
> KEYS *
> GET product:1
> INFO stats
```

### View Application Logs

```bash
docker-compose logs -f app
```

### Database Queries

```bash
docker exec -it cachesim-postgres psql -U postgres -d cachesim
```

## 🎓 Educational Use Cases

This simulator is designed to demonstrate:

1. **Cache Invalidation Patterns**: How different strategies handle cache updates
2. **Consistency Trade-offs**: Strong vs eventual consistency implications
3. **Performance Impact**: How cache hit ratios affect system performance
4. **Load Testing**: Measuring system behavior under different workloads
5. **System Design**: Multi-tier architecture patterns

## 🛠️ Development

### Adding New Cache Strategies

1. Extend `CacheService` in `src/services/cacheService.js`
2. Add strategy constant to `CACHE_STRATEGIES`
3. Implement strategy method
4. Update `ProductService` to use new strategy

### Adding New Consistency Models

1. Extend `CacheService` with new consistency logic
2. Add model constant to `CONSISTENCY_MODELS`
3. Update read/write operations accordingly

## 📝 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `POSTGRES_HOST` | PostgreSQL host | localhost |
| `POSTGRES_PORT` | PostgreSQL port | 5432 |
| `POSTGRES_DB` | Database name | cachesim |
| `POSTGRES_USER` | Database user | postgres |
| `POSTGRES_PASSWORD` | Database password | postgres |
| `REDIS_HOST` | Redis host | localhost |
| `REDIS_PORT` | Redis port | 6379 |
| `CACHE_TTL` | Default cache TTL (seconds) | 3600 |

## 🤝 Contributing

This is an educational project. Feel free to:
- Add new cache strategies
- Implement additional consistency models
- Enhance load testing scenarios
- Improve documentation

## 📄 License

MIT

## 🙏 Acknowledgments

Built as an educational resource for understanding distributed caching systems, system design patterns, and performance optimization techniques.

---

**Note**: This is a simulator designed for educational purposes. For production use, consider additional features like:
- Cache clustering/replication
- Advanced eviction policies (LRU, LFU)
- Cache warming strategies
- Distributed locking mechanisms
- Circuit breakers and fallback strategies

