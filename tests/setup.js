import os from 'node:os';
import path from 'node:path';

const suffix = `${process.pid}-${Date.now()}`;
process.env.SCAMSATHI_DATA_DIR = path.join(os.tmpdir(), `scamsathi-tests-${suffix}`);
process.env.DATA_BACKEND = 'file';
process.env.SCAMSATHI_TEST_SECRET = 'test-only-secret-not-for-production-1234567890';
process.env.NODE_ENV = 'test';
process.env.RATE_LIMIT_MAX_REQUESTS = '30';
process.env.RATE_LIMIT_WINDOW_MS = '60000';
