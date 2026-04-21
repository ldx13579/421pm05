const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// 公开路由 - 管理员登录
router.post('/login', [
  body('username').notEmpty().withMessage('用户名不能为空'),
  body('password').notEmpty().withMessage('密码不能为空')
], adminController.login);

// 需要管理员认证的路由
router.get('/profile', authenticateAdmin, adminController.getCurrentAdmin);
router.put('/password', authenticateAdmin, [
  body('oldPassword').notEmpty().withMessage('原密码不能为空'),
  body('newPassword').isLength({ min: 6 }).withMessage('新密码至少6个字符')
], adminController.changePassword);

module.exports = router;
