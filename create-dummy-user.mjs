import { hashPassword } from './lib/auth.js';
import * as db from './lib/db.js';

async function createUser() {
  const email = 'demo@scamsathi.local';
  const name = 'Demo User';
  const password = 'demo1234';
  const passwordHash = await hashPassword(password);
  
  try {
    const user = await db.insertOne('users', {
      name,
      email,
      passwordHash,
      role: 'user',
      status: 'active',
      preferences: { language: 'en', theme: 'dark' },
      createdAt: new Date(),
      lastLoginAt: null,
    });
    console.log('User created:', user);
  } catch (error) {
    if (error.message.includes('duplicate') || error.message.includes('E11000')) {
      console.log('User already exists');
    } else {
      console.error('Error:', error.message);
    }
  }
}

createUser();