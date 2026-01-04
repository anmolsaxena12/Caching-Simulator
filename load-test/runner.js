const http = require('http');
const https = require('https');
const { URL } = require('url');
const config = require('./config');

class LoadTestRunner {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.results = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      responseTimes: [],
      errors: [],
    };
  }

  async makeRequest(path, options = {}) {
    return new Promise((resolve, reject) => {
      const url = new URL(path, this.baseUrl);
      const httpModule = url.protocol === 'https:' ? https : http;

      const reqOptions = {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      };

      const startTime = Date.now();
      const req = httpModule.request(reqOptions, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          const responseTime = Date.now() - startTime;
          this.results.responseTimes.push(responseTime);
          this.results.totalRequests++;

          if (res.statusCode >= 200 && res.statusCode < 300) {
            this.results.successfulRequests++;
            try {
              const json = JSON.parse(data);
              // Try to infer cache hit/miss from response time (heuristic)
              if (responseTime < 10) {
                this.results.cacheHits++;
              } else {
                this.results.cacheMisses++;
              }
            } catch (e) {
              // Not JSON response
            }
          } else {
            this.results.failedRequests++;
            this.results.errors.push({
              statusCode: res.statusCode,
              path,
              responseTime,
            });
          }

          resolve({ statusCode: res.statusCode, data, responseTime });
        });
      });

      req.on('error', (error) => {
        this.results.failedRequests++;
        this.results.totalRequests++;
        this.results.errors.push({ error: error.message, path });
        reject(error);
      });

      if (options.body) {
        req.write(JSON.stringify(options.body));
      }

      req.end();
    });
  }

  async runScenario(scenario, strategy, consistency) {
    console.log(`\n🚀 Running ${scenario.name}`);
    console.log(`Strategy: ${strategy}, Consistency: ${consistency}`);
    console.log(`Duration: ${scenario.duration}s, Target RPS: ${scenario.rps}`);

    this.results = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      responseTimes: [],
      errors: [],
      strategy,
      consistency,
      scenario: scenario.name,
    };

    const headers = {
      'x-cache-strategy': strategy,
      'x-consistency-model': consistency,
    };

    const startTime = Date.now();
    const endTime = startTime + scenario.duration * 1000;
    const requestInterval = 1000 / scenario.rps;

    const requests = [];

    while (Date.now() < endTime) {
      const shouldRead = Math.random() < scenario.readRatio;
      
      if (shouldRead) {
        // Read operation - get random product ID (1-100)
        const productId = Math.floor(Math.random() * 100) + 1;
        requests.push(
          this.makeRequest(`/api/products/${productId}`, { headers })
            .catch((err) => console.error('Request error:', err.message))
        );
      } else {
        // Write operation - create or update product
        if (Math.random() < 0.5) {
          // Create
          requests.push(
            this.makeRequest('/api/products', {
              method: 'POST',
              headers,
              body: {
                name: `Product ${Date.now()}`,
                description: 'Load test product',
                price: Math.random() * 100,
                stock: Math.floor(Math.random() * 100),
                category: ['Electronics', 'Clothing', 'Books', 'Home'][Math.floor(Math.random() * 4)],
              },
            }).catch((err) => console.error('Request error:', err.message))
          );
        } else {
          // Update
          const productId = Math.floor(Math.random() * 100) + 1;
          requests.push(
            this.makeRequest(`/api/products/${productId}`, {
              method: 'PUT',
              headers,
              body: {
                price: Math.random() * 100,
                stock: Math.floor(Math.random() * 100),
              },
            }).catch((err) => console.error('Request error:', err.message))
          );
        }
      }

      // Rate limiting
      await new Promise((resolve) => setTimeout(resolve, requestInterval));
    }

    // Wait for all requests to complete
    await Promise.all(requests);

    return this.getResults();
  }

  getResults() {
    const responseTimes = this.results.responseTimes.sort((a, b) => a - b);
    const p50 = responseTimes[Math.floor(responseTimes.length * 0.5)];
    const p95 = responseTimes[Math.floor(responseTimes.length * 0.95)];
    const p99 = responseTimes[Math.floor(responseTimes.length * 0.99)];

    const hitRatio = this.results.totalRequests > 0
      ? ((this.results.cacheHits / this.results.totalRequests) * 100).toFixed(2)
      : 0;

    return {
      ...this.results,
      avgResponseTime: responseTimes.length > 0
        ? (responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length).toFixed(2)
        : 0,
      p50,
      p95,
      p99,
      hitRatio: `${hitRatio}%`,
      successRate: this.results.totalRequests > 0
        ? ((this.results.successfulRequests / this.results.totalRequests) * 100).toFixed(2)
        : 0,
    };
  }

  printResults(results) {
    console.log('\n📊 Test Results:');
    console.log('='.repeat(60));
    console.log(`Scenario: ${results.scenario}`);
    console.log(`Strategy: ${results.strategy}`);
    console.log(`Consistency: ${results.consistency}`);
    console.log('-'.repeat(60));
    console.log(`Total Requests: ${results.totalRequests}`);
    console.log(`Successful: ${results.successfulRequests}`);
    console.log(`Failed: ${results.failedRequests}`);
    console.log(`Success Rate: ${results.successRate}%`);
    console.log('-'.repeat(60));
    console.log(`Cache Hits: ${results.cacheHits}`);
    console.log(`Cache Misses: ${results.cacheMisses}`);
    console.log(`Hit Ratio: ${results.hitRatio}`);
    console.log('-'.repeat(60));
    console.log(`Avg Response Time: ${results.avgResponseTime}ms`);
    console.log(`P50: ${results.p50}ms`);
    console.log(`P95: ${results.p95}ms`);
    console.log(`P99: ${results.p99}ms`);
    console.log('='.repeat(60));
  }
}

async function runLoadTests() {
  console.log('🧪 Starting Load Test Suite');
  console.log(`Base URL: ${config.baseUrl}`);

  const runner = new LoadTestRunner(config.baseUrl);
  const allResults = [];

  // Test each strategy and consistency model combination
  for (const strategy of config.strategies) {
    for (const consistency of config.consistencyModels) {
      for (const [key, scenario] of Object.entries(config.scenarios)) {
        try {
          const results = await runner.runScenario(scenario, strategy, consistency);
          runner.printResults(results);
          allResults.push(results);

          // Reset metrics on server
          await runner.makeRequest('/api/cache/metrics/reset', { method: 'POST' });
          
          // Wait a bit between tests
          await new Promise((resolve) => setTimeout(resolve, 2000));
        } catch (error) {
          console.error(`Error running test: ${error.message}`);
        }
      }
    }
  }

  // Print summary
  console.log('\n\n📈 Summary Report');
  console.log('='.repeat(80));
  
  const summary = {};
  allResults.forEach((result) => {
    const key = `${result.strategy}-${result.consistency}`;
    if (!summary[key]) {
      summary[key] = {
        strategy: result.strategy,
        consistency: result.consistency,
        totalRequests: 0,
        avgHitRatio: 0,
        avgResponseTime: 0,
        scenarios: 0,
      };
    }
    summary[key].totalRequests += result.totalRequests;
    summary[key].avgHitRatio += parseFloat(result.hitRatio);
    summary[key].avgResponseTime += parseFloat(result.avgResponseTime);
    summary[key].scenarios++;
  });

  Object.values(summary).forEach((s) => {
    s.avgHitRatio = (s.avgHitRatio / s.scenarios).toFixed(2);
    s.avgResponseTime = (s.avgResponseTime / s.scenarios).toFixed(2);
  });

  console.table(summary);
}

// Run if called directly
if (require.main === module) {
  runLoadTests().catch(console.error);
}

module.exports = LoadTestRunner;

