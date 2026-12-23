import crypto from 'node:crypto';
import { primaryDb, openUserDb, runWithDb } from '../db/index.js';

// "scrypt$<salt hex>$<hash hex>" -- produced by hashPassword(), stored in
// auth_users.password_hash for every user beyond the primary env one.
export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPassword(password, stored) {
  const [scheme, saltHex, hashHex] = stored.split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

export function basicAuth(req, res, next) {
  const user = process.env.AUTH_USER;
  const pass = process.env.AUTH_PASS;

  if (!user || !pass) {
    // No credentials configured: fail closed rather than silently allowing access.
    return res.status(500).send('Server auth is not configured (AUTH_USER/AUTH_PASS missing)');
  }

  const header = req.headers.authorization || '';
  const [scheme, encoded] = header.split(' ');

  if (scheme === 'Basic' && encoded) {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8');
    const separatorIndex = decoded.indexOf(':');
    const reqUser = decoded.slice(0, separatorIndex);
    const reqPass = decoded.slice(separatorIndex + 1);

    // Primary user: the original env credentials, served from the primary DB.
    if (reqUser === user && reqPass === pass) {
      req.authUser = user;
      return next();
    }

    // Extra users: each served from their own DB file for this request.
    const extra = primaryDb.prepare('SELECT password_hash, db_file FROM auth_users WHERE username = ?').get(reqUser);
    if (extra && verifyPassword(reqPass, extra.password_hash)) {
      req.authUser = reqUser; // who's asking -- friends.js needs the login, not just the DB
      return runWithDb(openUserDb(extra.db_file), next);
    }
  }

  res.set('WWW-Authenticate', 'Basic realm="langapp"');
  return res.status(401).send('Authentication required');
}
