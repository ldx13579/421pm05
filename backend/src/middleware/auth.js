const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// 用户认证中间件
const authenticateUser = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: '未提供认证令牌' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const [users] = await pool.query(
      'SELECT id, username, email, role FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (users.length === 0) {
      return res.status(401).json({ message: '用户不存在' });
    }

    req.user = users[0];
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: '无效的令牌' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: '令牌已过期' });
    }
    res.status(500).json({ message: '服务器错误' });
  }
};

// 管理员认证中间件
const authenticateAdmin = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: '未提供认证令牌' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 检查是否是管理员表中的管理员
    if (decoded.isAdmin) {
      const [admins] = await pool.query(
        'SELECT id, username, email FROM admins WHERE id = ?',
        [decoded.adminId]
      );
      
      if (admins.length === 0) {
        return res.status(401).json({ message: '管理员不存在' });
      }
      
      req.admin = admins[0];
      next();
    } else {
      // 检查用户表中的管理员角色
      const [users] = await pool.query(
        'SELECT id, username, email, role FROM users WHERE id = ? AND role = "admin"',
        [decoded.userId]
      );

      if (users.length === 0) {
        return res.status(403).json({ message: '需要管理员权限' });
      }

      req.user = users[0];
      next();
    }
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: '无效的令牌' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: '令牌已过期' });
    }
    res.status(500).json({ message: '服务器错误' });
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (decoded.isAdmin) {
      req.admin = { id: decoded.adminId };
      req.user = null;
      return next();
    }

    const [users] = await pool.query(
      'SELECT id, username, email, role FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (users.length === 0) {
      req.user = null;
      return next();
    }

    req.user = users[0];
    next();
  } catch (error) {
    req.user = null;
    next();
  }
};

module.exports = { authenticateUser, authenticateAdmin, optionalAuth };
