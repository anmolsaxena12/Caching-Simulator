# Setup Guide

## Option 1: Using Docker Desktop (Recommended)

Docker Desktop provides a complete Docker environment with GUI management.

1. **Download Docker Desktop**:
   - Visit: https://www.docker.com/products/docker-desktop/
   - Download Docker Desktop for Mac (Apple Silicon or Intel)
   - Open the `.dmg` file and drag Docker to Applications

2. **Start Docker Desktop**:
   - Open Docker Desktop from Applications
   - Wait for Docker to start (whale icon in menu bar)

3. **Verify Installation**:
   ```bash
   docker --version
   docker compose version
   ```

4. **Start Services**:
   ```bash
   # Use 'docker compose' (newer) or 'docker-compose' (older)
   docker compose up -d
   # OR
   docker-compose up -d
   ```

### If `docker-compose` command not found

Newer Docker versions use `docker compose` (without hyphen) as a plugin. Try:

```bash
docker compose up -d
```

If that doesn't work, install docker-compose standalone:

```bash
# Using Homebrew
brew install docker-compose

# Or download directly
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

---

## Option 1b: Using Docker CLI with Colima (Alternative - No Desktop GUI)

If you prefer a lightweight Docker runtime without the Desktop GUI:

1. **Install Docker CLI and Colima**:
   ```bash
   # Install Docker CLI
   brew install docker
   
   # Install Colima (lightweight Docker runtime)
   brew install colima
   
   # Install Docker Compose plugin
   brew install docker-compose
   ```

2. **Configure Docker Compose plugin** (if needed):
   ```bash
   mkdir -p ~/.docker
   echo '{"cliPluginsExtraDirs": ["/opt/homebrew/lib/docker/cli-plugins"]}' > ~/.docker/config.json
   ```

3. **Start Colima**:
   ```bash
   # Start Colima (this starts the Docker daemon)
   colima start
   
   # Optional: Configure resources (default is usually fine)
   # colima start --cpu 4 --memory 8
   ```

4. **Verify Installation**:
   ```bash
   docker --version
   docker compose version
   colima status
   ```

5. **Start Services**:
   ```bash
   docker compose up -d
   ```

### Managing Colima

```bash
# Start Colima
colima start

# Stop Colima
colima stop

# Check status
colima status

# View logs
colima logs
```

---

## Option 2: Without Docker (Local Installation)

If you prefer not to use Docker, you can run PostgreSQL and Redis locally.

### Install PostgreSQL

**Using Homebrew**:
```bash
brew install postgresql@15
brew services start postgresql@15
```

**Create Database**:
```bash
createdb cachesim
# Or using psql
psql postgres
CREATE DATABASE cachesim;
\q
```

### Install Redis

**Using Homebrew**:
```bash
brew install redis
brew services start redis
```

**Verify Redis**:
```bash
redis-cli ping
# Should return: PONG
```

### Update Environment Variables

Create a `.env` file:

```bash
cp .env.example .env
```

The defaults should work if PostgreSQL and Redis are running locally on default ports.

### Initialize Database Schema

```bash
# Run the schema SQL
psql -d cachesim -f src/db/schema.sql
```

### Start the Application

```bash
npm start
```

---

## Quick Verification

After setup (either option), verify everything works:

```bash
# 1. Check services are running
# Docker:
docker compose ps
# OR Local:
brew services list

# 2. Seed the database
npm run seed

# 3. Start the server
npm start

# 4. Test the API (in another terminal)
curl http://localhost:3000/health
```

## Troubleshooting

### Port Already in Use

If ports 3000, 5432, or 6379 are already in use:

```bash
# Check what's using the port
lsof -i :5432
lsof -i :6379
lsof -i :3000

# Kill the process or change ports in .env
```

### PostgreSQL Connection Issues

```bash
# Check PostgreSQL is running
brew services list | grep postgresql

# Check connection
psql -d cachesim -c "SELECT 1;"
```

### Redis Connection Issues

```bash
# Check Redis is running
brew services list | grep redis

# Test connection
redis-cli ping
```

### Docker Issues

```bash
# Check Docker is running
docker ps

# View logs
docker compose logs
# OR
docker-compose logs

# Restart services
docker compose restart
# OR
docker-compose restart
```

**If using Colima**:
```bash
# Check Colima is running
colima status

# If not running, start it
colima start

# Check Docker is working
docker ps
```

