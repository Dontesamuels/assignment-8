// middleware/auth.js
const { User } = require('../database/setup');

module.exports = async function auth(req, res, next) {
  try {
    const userId = req.session && req.session.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized: not logged in' });

    const user = await User.findByPk(userId, { attributes: ['id', 'username', 'email'] });
    if (!user) return res.status(401).json({ message: 'Unauthorized: user not found' });

    req.user = user;
    next();
  } catch (err) {
    console.error('Auth middleware error', err);
    res.status(500).json({ message: 'Server error' });
  }
};
