module.exports = {
  baseUrl: process.env.LOAD_TEST_BASE_URL || 'http://localhost:3000',
  strategies: ['write-through', 'write-behind', 'write-around', 'cache-aside'],
  consistencyModels: ['strong', 'eventual', 'read-through'],
  scenarios: {
    readHeavy: {
      name: 'Read Heavy Workload',
      readRatio: 0.9,
      writeRatio: 0.1,
      duration: 60,
      rps: 100,
    },
    writeHeavy: {
      name: 'Write Heavy Workload',
      readRatio: 0.1,
      writeRatio: 0.9,
      duration: 60,
      rps: 50,
    },
    balanced: {
      name: 'Balanced Workload',
      readRatio: 0.7,
      writeRatio: 0.3,
      duration: 60,
      rps: 100,
    },
  },
};

