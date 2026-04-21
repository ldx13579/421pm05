const express = require('express');
const { body, oneOf } = require('express-validator');
const userController = require('../controllers/userController');
const { authenticateUser, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// ==================== 公开路由 ====================

// 用户注册
router.post('/register', [
  body('username')
    .notEmpty().withMessage('用户名不能为空')
    .trim()
    .isLength({ min: 3, max: 50 }).withMessage('用户名长度应在3-50个字符之间'),
  
  body('email')
    .notEmpty().withMessage('邮箱不能为空')
    .trim()
    .isEmail().withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),
  
  body('password')
    .notEmpty().withMessage('密码不能为空')
    .isLength({ min: 6 }).withMessage('密码至少6个字符'),
  
  body('nickname')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 }).withMessage('昵称长度应在1-50个字符之间')
], userController.register);

// 用户登录
router.post('/login', [
  body('username')
    .notEmpty().withMessage('用户名不能为空')
    .trim(),
  
  body('password')
    .notEmpty().withMessage('密码不能为空')
], userController.login);

// ==================== 需要认证的用户路由 ====================

// 获取当前用户信息
router.get('/profile', authenticateUser, userController.getCurrentUser);

// 更新用户信息（至少提供一个可更新字段）
router.put('/profile', authenticateUser, [
  // 至少提供一个可更新字段
  oneOf([
    body('nickname').exists(),
    body('email').exists(),
    body('avatar').exists(),
    body('bio').exists()
  ], '请至少提供一个要更新的字段'),
  
  // 昵称验证（可选，但如果提供了需要满足规则）
  body('nickname')
    .optional()
    .trim()
    .notEmpty().withMessage('昵称不能为空')
    .isLength({ min: 1, max: 50 }).withMessage('昵称长度应在1-50个字符之间'),
  
  // 邮箱验证（可选）
  body('email')
    .optional()
    .trim()
    .notEmpty().withMessage('邮箱不能为空')
    .isEmail().withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),
  
  // 头像验证（可选，允许空字符串用于清除头像）
  body('avatar')
    .optional()
    .custom((value) => {
      if (value === null || value === undefined) return true;
      if (typeof value !== 'string') return false;
      if (value.trim() === '') return true; // 允许空字符串
      // 简单URL格式验证
      try {
        new URL(value.trim());
        return true;
      } catch {
        return false;
      }
    }).withMessage('头像URL格式不正确'),
  
  // 简介验证（可选）
  body('bio')
    .optional()
    .custom((value) => {
      if (value === null || value === undefined) return true;
      if (typeof value === 'string') return true;
      return false;
    }).withMessage('个人简介格式不正确')
], userController.updateProfile);

// 修改密码
router.put('/password', authenticateUser, [
  body('oldPassword')
    .notEmpty().withMessage('原密码不能为空'),
  
  body('newPassword')
    .notEmpty().withMessage('新密码不能为空')
    .isLength({ min: 6 }).withMessage('新密码至少6个字符')
], userController.changePassword);

// ==================== 管理员路由 ====================

// 获取用户列表
router.get('/', authenticateAdmin, userController.getUsers);

// 获取单个用户详情
router.get('/:id', authenticateAdmin, userController.getUserById);

// 删除用户
router.delete('/:id', authenticateAdmin, userController.deleteUser);

// 更新用户角色
router.put('/:id/role', authenticateAdmin, [
  body('role')
    .notEmpty().withMessage('角色不能为空')
    .isIn(['user', 'admin']).withMessage('无效的角色')
], userController.updateUserRole);

module.exports = router;
