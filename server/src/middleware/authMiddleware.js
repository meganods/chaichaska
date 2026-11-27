const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { findAdminById, isTokenRevoked } = require('../models/adminModel');
const { AuthError } = require('../utils/errors');

async function authenticateAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new AuthError('Missing or invalid authorization token.', 401);
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      throw new AuthError('Session expired or invalid token. Please log in again.', 401);
    }

    if (await isTokenRevoked(decoded.jti)) {
      throw new AuthError('Token has been logged out. Please log in again.', 401);
    }

    const admin = await findAdminById(decoded.sub);
    if (!admin || !admin.is_active) {
      throw new AuthError('Admin account is inactive or no longer exists.', 401);
    }

    req.admin = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    };
    req.tokenPayload = decoded;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAdminRole(req, res, next) {
  if (!req.admin || !['admin', 'super_admin'].includes(req.admin.role)) {
    return next(new AuthError('You do not have permission to access this resource.', 403));
  }
  return next();
}

module.exports = {
  authenticateAdmin,
  requireAdminRole,
};
