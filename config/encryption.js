const crypto = require('crypto');

const DEFAULT_SECRET_KEY = process.env.ENCRYPTION_SECRET_KEY || 'userKey';

function encryptPassword(message, secretKey = DEFAULT_SECRET_KEY) {
    if (!message) {
        throw new Error('Password is required for encryption.');
    }

    const key = crypto.createHash('sha256').update(String(secretKey)).digest();
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);

    let encrypted = cipher.update(String(message), 'utf8', 'hex');
    encrypted += cipher.final('hex');

    return `${iv.toString('hex')}:${encrypted}`;
}

module.exports = { encryptPassword };

if (require.main === module) {
    const message = process.argv[2];

    if (!message) {
        console.error('Usage: node config/encryption.js "your_password"');
        process.exit(1);
    }

    const encryptedValue = encryptPassword(message);
    console.log(encryptedValue);
}