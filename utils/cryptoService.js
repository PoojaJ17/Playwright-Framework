/**
 * utils/cryptoService.js
 * Handle password encryption/decryption
 * Separated from page objects for reusability & testability
 * 
 * Usage:
 *   import { decryptPassword } from '../utils/cryptoService';
 *   const password = decryptPassword(encryptedValue, secretKey);
 */

import crypto from 'crypto';

/**
 * Decrypt AES-256-CBC encrypted password
 * @param {string} encryptedPassword - Format: "iv:encryptedHex"
 * @param {string} secretKey - Encryption secret
 * @returns {string} - Decrypted password
 * @throws {Error} if format or key is invalid
 */
export function decryptPassword(encryptedPassword, secretKey) {
  if (!encryptedPassword?.trim() || !secretKey?.trim()) {
    throw new Error('Invalid encrypted password or secret key.');
  }

  const [ivHex, encryptedHex] = encryptedPassword.split(':');
  
  if (!ivHex || !encryptedHex) {
    throw new Error(
      'Invalid encrypted password format. Expected "iv:encryptedHex". ' +
      `Got: ${encryptedPassword}`
    );
  }

  try {
    const key = crypto.createHash('sha256').update(String(secretKey)).digest();
    const iv = Buffer.from(ivHex, 'hex');
    const encrypted = Buffer.from(encryptedHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);

    let decrypted = decipher.update(encrypted, undefined, 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    throw new Error(`Failed to decrypt password: ${error.message}`);
  }
}

/**
 * Load credentials from JSON and decrypt password
 * @param {object} credentialsData - Credentials JSON object
 * @returns {object} - { username, password }
 */
export function loadCredentials(credentialsData) {
  if (!credentialsData?.credentials) {
    throw new Error('Credentials data structure is invalid.');
  }

  const { username, encryptedPassword, secretKey } = credentialsData.credentials;
  const key = secretKey || process.env.ENCRYPTION_SECRET_KEY;

  if (!username) {
    throw new Error('Username is missing from credentials.');
  }

  if (!encryptedPassword) {
    throw new Error('Encrypted password is missing from credentials.');
  }

  if (!key) {
    throw new Error(
      'Secret key not found. Set ENCRYPTION_SECRET_KEY env var or add secretKey to credentials.json'
    );
  }

  const password = decryptPassword(encryptedPassword, key);

  return { username, password };
}
