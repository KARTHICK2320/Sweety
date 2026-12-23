import bcrypt from 'bcryptjs';
import express from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/errors.js';

const duplicateEmailMessage = 'This email is already registered. Log in instead.';
const emailPattern = /^\S+@\S+\.\S+$/;

function createToken(userId, remember = false) {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET must be configured before issuing tokens.');
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: remember ? '30d' : '1d' });
}

function getPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

export function createAuthRouter(pool) {
  const router = express.Router();

  router.post('/register', async (request, response) => {
    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';
    const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
    const password = typeof request.body?.password === 'string' ? request.body.password : '';

    if (!name) throw new ApiError(400, 'Please enter your name.');
    if (!email) throw new ApiError(400, 'Please enter your email address.');
    if (!emailPattern.test(email)) throw new ApiError(400, 'Please enter a valid email address.');
    if (!password) throw new ApiError(400, 'Please enter a password.');
    if (password.length < 8) throw new ApiError(400, 'Password must be at least 8 characters.');

    const passwordHash = await bcrypt.hash(password, 10);
    let result;
    try {
      result = await pool.query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
        [name, email, passwordHash],
      );
    } catch (error) {
      if (error.code === '23505') throw new ApiError(409, duplicateEmailMessage);
      throw error;
    }

    const user = getPublicUser(result.rows[0]);
    return response.status(201).json({ token: createToken(user.id), user });
  });

  router.post('/login', async (request, response) => {
    const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
    const password = typeof request.body?.password === 'string' ? request.body.password : '';
    const remember = request.body?.remember === true;
    if (!email || !password) throw new ApiError(400, 'Please enter your email address and password.');

    const result = await pool.query('SELECT id, name, email, password_hash FROM users WHERE email = $1', [email]);
    const userRow = result.rows[0];
    const passwordMatches = userRow ? await bcrypt.compare(password, userRow.password_hash) : false;
    if (!passwordMatches) throw new ApiError(401, 'Invalid email or password.');

    const user = getPublicUser(userRow);
    return response.json({ token: createToken(user.id, remember), user });
  });

  return router;
}
