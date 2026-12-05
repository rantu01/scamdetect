import * as db from './lib/db.js';

async function testDb() {
  try {
    const user = await db.findOne('users', { email: 'demo@scamsathi.local' });
    console.log('User found:', user);
  } catch (error) {
    console.error('Error:', error);
  }
}

testDb();