
const crypto = require('crypto');
const User = require('../models/User');

const SECRET =
  process.env.JWT_SECRET ||
  'murabbi-local-development-secret-change-before-deployment';

module.exports = async function notificationAuth(req, res, next) {
  try {
    const token = String(
      req.headers.authorization || ''
    ).replace(/^Bearer\s+/i, '');

    const parts = token.split('.');

    if (parts.length !== 3) {
      return res.status(401).json({
        message: 'Please sign in again.'
      });
    }

    const unsigned = `${parts[0]}.${parts[1]}`;

    const expected = crypto
      .createHmac('sha256', SECRET)
      .update(unsigned)
      .digest();

    const supplied = Buffer.from(
      parts[2],
      'base64url'
    );

    if (
      supplied.length !== expected.length ||
      !crypto.timingSafeEqual(supplied, expected)
    ) {
      return res.status(401).json({
        message: 'Invalid session.'
      });
    }

    const payload = JSON.parse(
      Buffer.from(parts[1], 'base64url').toString('utf8')
    );

    if (
      !payload.exp ||
      payload.exp < Date.now() / 1000
    ) {
      return res.status(401).json({
        message: 'Session expired.'
      });
    }

    const user = await User.findById(payload.sub);

    if (!user) {
      return res.status(401).json({
        message: 'Account not found.'
      });
    }

    req.user = user;

    next();

  } catch (error) {
    next(error);
  }
};
