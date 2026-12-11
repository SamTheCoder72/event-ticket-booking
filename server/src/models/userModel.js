const db = require('../config/db');

/**
 * Find a user record (including passwordHash) by normalized email.
 */
function findByEmail(email) {
  return db
    .prepare('SELECT id, name, email, passwordHash, role, createdAt FROM users WHERE email = ?')
    .get(email);
}

/**
 * Find a public user record by ID.
 */
function findById(id) {
  return db
    .prepare('SELECT id, name, email, role, createdAt FROM users WHERE id = ?')
    .get(id);
}

/**
 * Insert a new user into SQLite and return the public user record.
 */
function createUser({ name, email, passwordHash, role = 'user' }) {
  const result = db
    .prepare('INSERT INTO users (name, email, passwordHash, role) VALUES (?, ?, ?, ?)')
    .run(name, email, passwordHash, role);

  return findById(result.lastInsertRowid);
}

module.exports = {
  findByEmail,
  findById,
  createUser,
};
