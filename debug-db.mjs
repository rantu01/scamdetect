import * as db from './lib/db.js';

async function testDb() {
  try {
    console.log('Backend:', db.backend);
    console.log('Data dir:', process.env.SCAMSATHI_DATA_DIR || process.cwd() + '/.data');
    
    const user = await db.findOne('users', { email: 'demo@scamsathi.local' });
    console.log('User found:', user);
  } catch (error) {
    console.error('Error:', error);
  }
}

testDb();