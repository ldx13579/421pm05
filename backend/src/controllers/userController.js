const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const { validationResult } = require('express-validator');

const userController = {
  // 用户注册
  async register(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          message: '数据验证失败', 
          errors: errors.array() 
        });
      }

      const { username, email, password, nickname } = req.body;

      // 检查用户名是否已存在
      if (await userModel.usernameExists(username)) {
        return res.status(400).json({ message: '用户名已存在' });
      }

      // 检查邮箱是否已存在
      if (await userModel.emailExists(email)) {
        return res.status(400).json({ message: '邮箱已被注册' });
      }

      // 创建用户
      const userId = await userModel.create(username, email, password, nickname);
      const user = await userModel.findById(userId);

      // 生成JWT token
      const token = jwt.sign(
        { userId: user.id },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      res.status(201).json({
        message: '注册成功',
        token,
        user
      });
    } catch (error) {
      console.error('注册错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 用户登录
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

      // 查找用户
      const user = await userModel.findByUsernameWithPassword(username);
      if (!user) {
        return res.status(401).json({ message: '用户名或密码错误' });
      }

      // 验证密码
      const isPasswordValid = await userModel.verifyPassword(user, password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: '用户名或密码错误' });
      }

      // 生成JWT token
      const token = jwt.sign(
        { userId: user.id },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      // 移除密码字段
      const { password: _, ...userWithoutPassword } = user;

      res.json({
        message: '登录成功',
        token,
        user: userWithoutPassword
      });
    } catch (error) {
      console.error('登录错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取当前用户信息
  async getCurrentUser(req, res) {
    try {
      const user = await userModel.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ message: '用户不存在' });
      }
      res.json(user);
    } catch (error) {
      console.error('获取用户信息错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 更新用户信息
  async updateProfile(req, res) {
    try {
      const { nickname, avatar, bio, email } = req.body;
      const userId = req.user.id;

      // 检查邮箱是否已被其他用户使用
      if (email) {
        const existingUser = await userModel.findByEmail(email);
        if (existingUser && existingUser.id !== userId) {
          return res.status(400).json({ message: '邮箱已被使用' });
        }
      }

      const updates = {};
      if (nickname) updates.nickname = nickname;
      if (avatar) updates.avatar = avatar;
      if (bio) updates.bio = bio;
      if (email) updates.email = email;

      const success = await userModel.update(userId, updates);
      if (!success) {
        return res.status(400).json({ message: '更新失败' });
      }

      const user = await userModel.findById(userId);
      res.json({
        message: '更新成功',
        user
      });
    } catch (error) {
      console.error('更新用户信息错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 修改密码
  async changePassword(req, res) {
    try {
      const { oldPassword, newPassword } = req.body;
      const userId = req.user.id;

      // 验证旧密码
      const user = await userModel.findByUsernameWithPassword(req.user.username);
      const isOldPasswordValid = await userModel.verifyPassword(user, oldPassword);
      
      if (!isOldPasswordValid) {
        return res.status(400).json({ message: '原密码错误' });
      }

      const success = await userModel.updatePassword(userId, newPassword);
      if (!success) {
        return res.status(400).json({ message: '密码修改失败' });
      }

      res.json({ message: '密码修改成功' });
    } catch (error) {
      console.error('修改密码错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员获取用户列表
  async getUsers(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const offset = (page - 1) * limit;

      const users = await userModel.findAll(limit, offset);
      const total = await userModel.getCount();

      res.json({
        users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('获取用户列表错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员获取单个用户详情
  async getUserById(req, res) {
    try {
      const { id } = req.params;
      const user = await userModel.findById(id);
      
      if (!user) {
        return res.status(404).json({ message: '用户不存在' });
      }

      res.json(user);
    } catch (error) {
      console.error('获取用户详情错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员删除用户
  async deleteUser(req, res) {
    try {
      const { id } = req.params;
      
      // 不能删除自己
      if (parseInt(id) === req.user.id) {
        return res.status(400).json({ message: '不能删除自己的账户' });
      }

      const success = await userModel.delete(id);
      if (!success) {
        return res.status(404).json({ message: '用户不存在' });
      }

      res.json({ message: '用户已删除' });
    } catch (error) {
      console.error('删除用户错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员更新用户角色
  async updateUserRole(req, res) {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!['user', 'admin'].includes(role)) {
        return res.status(400).json({ message: '无效的角色' });
      }

      const success = await userModel.updateRole(id, role);
      if (!success) {
        return res.status(404).json({ message: '用户不存在' });
      }

      const user = await userModel.findById(id);
      res.json({
        message: '角色更新成功',
        user
      });
    } catch (error) {
      console.error('更新用户角色错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = userController;
