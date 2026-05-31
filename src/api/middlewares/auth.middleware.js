import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { User } from '../../models/User.js';

export const verifyToken = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    console.log('DEBUG [verifyToken]: No token provided in headers.');
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    console.log('DEBUG [verifyToken]: Received token:', token.substring(0, 15) + '...');
    const decoded = jwt.verify(token, env.JWT_SECRET);
    console.log('DEBUG [verifyToken]: Decoded token ID:', decoded.id);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) {
      console.log('DEBUG [verifyToken]: User not found in database for ID:', decoded.id);
      throw new Error('User not found');
    }
    console.log('DEBUG [verifyToken]: Authentication successful for user:', req.user.email);
    next();
  } catch (error) {
    console.error('DEBUG [verifyToken]: Verification failed:', error.message);
    res.status(401).json({ error: 'Invalid token.' });
  }
};

export const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Access denied. Admin privileges required.' });
  }
};
