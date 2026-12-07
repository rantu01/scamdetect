// Password Strength Analyzer & Secure Generator
// analyzePassword is pure JavaScript and safe for both server and client.
// generatePassword uses Web Crypto API and is intended for Client Components only.

const COMMON_PASSWORDS = new Set([
  '123456', 'password', '123456789', '12345678', '12345', '1234567',
  'qwerty', 'abc123', '111111', '123123', 'dragon', 'monkey', 'letmein',
  'login', 'admin', 'welcome', 'shadow', 'sunshine', 'trustno1',
  'princess', 'football', 'superman', 'batman', 'michael', 'charlie',
  'ashley', 'micheal', 'bailey', 'passw0rd', 'iloveyou', 'flower',
  'common', 'bangladesh', 'dhaka', '1234567890', '000000',
]);

export function analyzePassword(password) {
  const issues = [];
  let score = 0;

  if (!password) return { score: 0, strength: 'empty', issues: [], suggestions: [], crackTime: 'N/A' };

  // Length checks
  if (password.length >= 8) score += 15;
  else issues.push('Password is shorter than 8 characters');
  if (password.length >= 12) score += 15;
  if (password.length >= 16) score += 10;

  // Character variety
  if (/[a-z]/.test(password)) score += 10;
  else issues.push('Add lowercase letters');
  if (/[A-Z]/.test(password)) score += 10;
  else issues.push('Add uppercase letters');
  if (/[0-9]/.test(password)) score += 10;
  else issues.push('Add numbers');
  if (/[^a-zA-Z0-9]/.test(password)) score += 15;
  else issues.push('Add special characters (!@#$%^&*)');

  // Common password check
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    issues.push('This is a commonly used password');
    score -= 30;
  }

  // Repeated characters
  if (/(.)\1{2,}/.test(password)) {
    issues.push('Avoid repeated characters');
    score -= 10;
  }

  // Sequential patterns
  if (/12345|abcde|qwert/.test(password.toLowerCase())) {
    issues.push('Avoid sequential patterns');
    score -= 10;
  }

  score = Math.max(0, Math.min(100, score));

  let strength;
  if (score >= 80) strength = 'strong';
  else if (score >= 60) strength = 'good';
  else if (score >= 40) strength = 'fair';
  else if (score >= 20) strength = 'weak';
  else strength = 'very-weak';

  const suggestions = [];
  if (score < 80) suggestions.push('Use a passphrase of 3+ random words');
  if (score < 60) suggestions.push('Mix uppercase, lowercase, numbers, and symbols');
  if (score < 40) suggestions.push('Make it at least 12 characters long');
  if (issues.includes('This is a commonly used password')) {
    suggestions.push('Never use common words or simple patterns');
  }

  let crackTime;
  if (score < 20) crackTime = 'Instant';
  else if (score < 40) crackTime = 'Minutes';
  else if (score < 60) crackTime = 'Hours';
  else if (score < 80) crackTime = 'Days';
  else crackTime = 'Years';

  return { score, strength, issues, suggestions, crackTime };
}

const CHAR_SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digit: '0123456789',
  symbol: '!@#$%^&*()-_=+[]{}|;:,.<>?/',
};

// Client-side only: uses Web Crypto API. Call from Client Components or browser console.
export function generatePassword({
  length = 16, includeLower = true, includeUpper = true, includeDigit = true, includeSymbol = true,
} = {}) {
  if (typeof window === 'undefined') {
    throw new Error('generatePassword must be called in a browser environment');
  }
  let pool = '';
  if (includeLower) pool += CHAR_SETS.lower;
  if (includeUpper) pool += CHAR_SETS.upper;
  if (includeDigit) pool += CHAR_SETS.digit;
  if (includeSymbol) pool += CHAR_SETS.symbol;

  if (!pool) throw new Error('At least one character set must be selected');

  const bytes = window.crypto.getRandomValues(new Uint8Array(length));
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += pool[bytes[i] % pool.length];
  }
  return result;
}
