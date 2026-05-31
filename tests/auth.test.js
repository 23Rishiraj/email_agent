import request from 'supertest';
import express from 'express';
import { authRouter } from '../src/api/routes/auth.routes.js';
import { User } from '../src/models/User.js';

const app = express();
app.use(express.json());
app.use('/api/auth', authRouter);

describe('Auth API', () => {
  it('should register a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@agent.corp',
        password: 'password123',
        role: 'recruiter'
      });
      
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toHaveProperty('email', 'test@agent.corp');
  });

  it('should not register user with duplicate email', async () => {
    await User.create({ email: 'duplicate@agent.corp', password: 'password123' });
    
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'duplicate@agent.corp',
        password: 'password123'
      });
      
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Email already in use');
  });

  it('should login an existing user', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        email: 'login@agent.corp',
        password: 'password123',
        role: 'admin'
      });
      
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'login@agent.corp',
        password: 'password123'
      });
      
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.role).toBe('admin');
  });
});
