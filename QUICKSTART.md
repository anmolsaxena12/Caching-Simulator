# Quick Start Guide

Get the Distributed Cache Simulator up and running in 5 minutes!

## Prerequisites

- **Node.js 18+** installed
- **Docker Desktop** (recommended) OR **Docker CLI with Colima** OR **PostgreSQL & Redis** installed locally

> **Need help setting up?** See [SETUP.md](SETUP.md) for installation instructions.

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Start Services

### With Docker (Recommended):

```bash
# Try the newer command first
docker compose up -d

# OR if that doesn't work, try:
docker-compose up -d
```

> **Note**: If you get "command not found", install Docker Desktop from https://www.docker.com/products/docker-desktop/ or see [SETUP.md](SETUP.md) for local setup.

### Without Docker (Local Services):

Make sure PostgreSQL and Redis are running locally, then skip to Step 3.

This starts:
- PostgreSQL (port 5432)
- Redis (port 6379)
- Node.js app (port 3000)

Wait ~10 seconds for services to be ready.

## Step 3: Seed Database

```bash
npm run seed
```

This creates 100 sample products for testing.

## Step 4: Start the Server

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

## Step 5: Test It!

### Health Check
```bash
curl http://localhost:3000/health
```

### Get a Product
```bash
curl http://localhost:3000/api/products/1
```

### Create a Product
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Product",
    "price": 99.99,
    "category": "Electronics"
  }'
```

### Check Cache Stats
```bash
curl http://localhost:3000/api/cache/stats
```

## Step 6: Run Load Tests

```bash
npm run load-test
```

## Troubleshooting

### Docker not found?
- **Recommended**: Install Docker Desktop: https://www.docker.com/products/docker-desktop/
- **Alternative**: Install Docker CLI with Colima (no GUI):
  ```bash
  brew install docker colima docker-compose
  colima start
  ```
- **Or**: Use local setup: See [SETUP.md](SETUP.md)

### Services won't start?
```bash
# Check if ports are in use
lsof -i :3000
lsof -i :5432
lsof -i :6379

# View logs (Docker)
docker compose logs
# OR
docker-compose logs
```

### Database connection errors?
```bash
# Docker: Wait a bit longer for PostgreSQL to initialize
sleep 5
docker compose restart app

# Local: Check PostgreSQL is running
brew services list | grep postgresql
psql -d cachesim -c "SELECT 1;"
```

### Redis connection errors?
```bash
# Docker: Check Redis is running
docker exec -it cachesim-redis redis-cli ping
# Should return: PONG

# Local: Check Redis is running
brew services list | grep redis
redis-cli ping
```

## Next Steps

- Read [README.md](README.md) for full documentation
- Check [EXAMPLES.md](EXAMPLES.md) for usage examples
- Experiment with different cache strategies via headers:
  - `X-Cache-Strategy: write-through|write-behind|write-around|cache-aside`
  - `X-Consistency-Model: strong|eventual|read-through`

## Stop Services

### Docker:
```bash
docker compose down
# OR
docker-compose down
```

To also remove data volumes:
```bash
docker compose down -v
# OR
docker-compose down -v
```

### Local Services:
```bash
# Stop PostgreSQL
brew services stop postgresql@15

# Stop Redis
brew services stop redis
```

