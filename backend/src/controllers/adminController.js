const jwt = require('jsonwebtoken');
const adminModel = require('../models/adminModel');
const { validationResult } = require('express-validator');

const adminController = {
  // 管理员登录
  async login(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          message: '数据验证失败', 
          errors: errors.array() 
        });
      }

      const { username, password } = req.body;

      // 查找管理员
      const admin = await adminModel.findByUsernameWithPassword(username);
      if (!admin) {
        return res.status(401).json({ message: '用户名或密码错误' });
      }

      // 验证密码
      const isPasswordValid = await adminModel.verifyPassword(admin, password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: '用户名或密码错误' });
      }

      // 生成JWT token
      const token = jwt.sign(
        { adminId: admin.id, isAdmin: true },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      // 移除密码字段
      const { password: _, ...adminWithoutPassword } = admin;

      res.json({
        message: '登录成功',
        token,
        admin: adminWithoutPassword
      });
    } catch (error) {
      console.error('管理员登录错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取当前管理员信息
  async getCurrentAdmin(req, res) {
    try {
      let admin;
      if (req.admin) {
        admin = req.admin;
      } else if (req.user && req.user.role === 'admin') {
        admin = req.user;
      }

      if (!admin) {
        return res.status(404).json({ message: '管理员不存在' });
      }

      res.json(admin);
    } catch (error) {
      console.error('获取管理员信息错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 修改管理员密码
  async changePassword(req, res) {
    try {
      const { oldPassword, newPassword } = req.body;
      let adminId;

      if (req.admin) {
        adminId = req.admin.id;
      } else if (req.user && req.user.role === 'admin') {
        adminId = req.user.id;
      }

      if (!adminId) {
        return res.status(401).json({ message: '未授权' });
      }

      // 验证旧密码
      const admin = await adminModel.findByUsernameWithPassword(req.admin?.username || req.user?.username);
      if (!admin) {
        return res.status(404).json({ message: '管理员不存在' });
      }

      const isOldPasswordValid = await adminModel.verifyPassword(admin, oldPassword);
      if (!isOldPasswordValid) {
        return res.status(400).json({ message: '原密码错误' });
      }

      const success = await adminModel.updatePassword(adminId, newPassword);
      if (!success) {
        return res.status(400).json({ message: '密码修改失败' });
      }

      res.json({ message: '密码修改成功' });
    } catch (error) {
      console.error('修改管理员密码错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = adminController;
