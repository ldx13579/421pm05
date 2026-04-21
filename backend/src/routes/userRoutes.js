const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { authenticateUser, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// 公开路由
router.post('/register', [
  body('username').notEmpty().withMessage('用户名不能为空').isLength({ min: 3, max: 50 }).withMessage('用户名长度应在3-50个字符之间'),
  body('email').isEmail().withMessage('请输入有效的邮箱地址'),
  body('password').isLength({ min: 6 }).withMessage('密码至少6个字符')
], userController.register);

router.post('/login', [
  body('username').notEmpty().withMessage('用户名不能为空'),
  body('password').notEmpty().withMessage('密码不能为空')
], userController.login);

// 需要认证的用户路由
router.get('/profile', authenticateUser, userController.getCurrentUser);
router.put('/profile', authenticateUser, userController.updateProfile);
router.put('/password', authenticateUser, [
  body('oldPassword').notEmpty().withMessage('原密码不能为空'),
  body('newPassword').isLength({ min: 6 }).withMessage('新密码至少6个字符')
], userController.changePassword);

// 管理员路由
router.get('/', authenticateAdmin, userController.getUsers);
router.get('/:id', authenticateAdmin, userController.getUserById);
router.delete('/:id', authenticateAdmin, userController.deleteUser);
router.put('/:id/role', authenticateAdmin, [
  body('role').isIn(['user', 'admin']).withMessage('无效的角色')
], userController.updateUserRole);

module.exports = router;
