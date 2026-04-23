);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          message: '数据验证失败', 
          errors: errors.array() 
        });
      }

      const { username, email, password, nickname } = req.body;

      // 调用 model 层进行完整验证和创建const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const { ValidationError } = require('../models/userModel');
const { validationResult } = require('express-validator');

const userController = {
  // 用户注册
  async register(req, res) {
    try {
      const errors = validationResult(req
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
      
      // 处理验证错误
      if (error instanceof ValidationError) {
        return res.status(400).json({ 
          message: error.message,
          field: error.field,
          details: error.details
        });
      }

      // 处理重复键错误（数据库层面的兜底）
      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage?.includes('username')) {
          return res.status(400).json({ message: '用户名已存在' });
        }
        if (error.sqlMessage?.includes('email')) {
          return res.status(400).json({ message: '邮箱已被注册' });
        }
        if (error.sqlMessage?.includes('nickname')) {
          return res.status(400).json({ message: '昵称已被使用' });
        }
      }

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

      // 构建更新对象
      const updates = {};
      
      // 只添加提供的字段，允许用户清除某些字段（如 avatar, bio）
      if (nickname !== undefined && nickname !== null) {
        updates.nickname = nickname;
      }
      if (email !== undefined && email !== null) {
        updates.email = email;
      }
      if (avatar !== undefined) {
        updates.avatar = avatar;
      }
      if (bio !== undefined) {
        updates.bio = bio;
      }

      // 如果没有任何可更新的字段
      if (Object.keys(updates).length === 0) {
        const user = await userModel.findById(userId);
        return res.json({
          message: '没有需要更新的字段',
          user
        });
      }

      // ========== 显式唯一性校验（昵称） ==========
      if (updates.nickname !== undefined) {
        const trimmedNickname = updates.nickname?.trim?.() || '';
        
        // 空昵称不允许
        if (trimmedNickname === '') {
          return res.status(400).json({
            message: '昵称不能为空',
            field: 'nickname'
          });
        }
        
        // 检查昵称是否已被其他用户使用
        const nicknameExists = await userModel.nicknameExists(trimmedNickname, userId);
        if (nicknameExists) {
          return res.status(400).json({
            message: '昵称已被其他用户使用，请使用其他昵称',
            field: 'nickname'
          });
        }
      }

      // ========== 显式唯一性校验（邮箱） ==========
      if (updates.email !== undefined) {
        const trimmedEmail = updates.email?.trim?.() || '';
        
        // 空邮箱不允许
        if (trimmedEmail === '') {
          return res.status(400).json({
            message: '邮箱不能为空',
            field: 'email'
          });
        }
        
        // 检查邮箱是否已被其他用户使用
        const emailExists = await userModel.emailExistsForOtherUser(trimmedEmail, userId);
        if (emailExists) {
          return res.status(400).json({
            message: '该邮箱已被其他账户使用',
            field: 'email'
          });
        }
      }

      // 调用 model 层进行验证和更新
      const result = await userModel.update(userId, updates, userId);
      
      if (!result.success) {
        // 没有实际更新（可能是所有字段都和原值相同）
        return res.json({
          message: result.message || '没有需要更新的字段',
          user: result.user
        });
      }

      res.json({
        message: result.message || '更新成功',
        user: result.user
      });
    } catch (error) {
      console.error('更新用户信息错误:', error);
      
      // 处理验证错误
      if (error instanceof ValidationError) {
        return res.status(400).json({ 
          message: error.message,
          field: error.field,
          details: error.details
        });
      }

      // 处理重复键错误（数据库层面的兜底）
      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage?.includes('email')) {
          return res.status(400).json({ message: '邮箱已被其他账户使用' });
        }
        if (error.sqlMessage?.includes('nickname')) {
          return res.status(400).json({ message: '昵称已被其他用户使用' });
        }
      }

      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 修改密码
  async changePassword(req, res) {
    try {
      const { oldPassword, newPassword } = req.body;
      const userId = req.user.id;

      // 基础校验
      if (!oldPassword || oldPassword.trim() === '') {
        return res.status(400).json({ 
          message: '请输入原密码',
          field: 'oldPassword'
        });
      }

      if (!newPassword || newPassword.trim() === '') {
        return res.status(400).json({ 
          message: '请输入新密码',
          field: 'newPassword'
        });
      }

      // ========== 显式校验：新密码长度 ==========
      if (newPassword.length < 6) {
        return res.status(400).json({
          message: '新密码至少需要6个字符',
          field: 'newPassword'
        });
      }

      // ========== 显式校验：获取用户信息验证密码 ==========
      // 先获取当前用户（带密码）
      const currentUser = await userModel.findById(userId);
      if (!currentUser) {
        return res.status(404).json({ message: '用户不存在' });
      }
      
      const userWithPassword = await userModel.findByUsernameWithPassword(currentUser.username);
      
      // 验证原密码是否正确
      const isOldPasswordValid = await userModel.verifyPassword(userWithPassword, oldPassword);
      if (!isOldPasswordValid) {
        return res.status(400).json({
          message: '原密码不正确',
          field: 'oldPassword'
        });
      }

      // ========== 显式校验：新旧密码是否相同 ==========
      const isSameAsOld = await userModel.verifyPassword(userWithPassword, newPassword);
      if (isSameAsOld) {
        return res.status(400).json({
          message: '新密码不能与旧密码相同，请输入新的密码',
          field: 'newPassword'
        });
      }

      // 调用 model 层更新密码
      const success = await userModel.updatePassword(userId, newPassword, oldPassword);
      
      if (success) {
        res.json({ message: '密码修改成功' });
      } else {
        res.status(400).json({ message: '密码修改失败，请稍后重试' });
      }
    } catch (error) {
      console.error('修改密码错误:', error);
      
      // 处理验证错误
      if (error instanceof ValidationError) {
        return res.status(400).json({ 
          message: error.message,
          field: error.field
        });
      }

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

      // 验证用户是否存在
      const user = await userModel.findById(id);
      if (!user) {
        return res.status(404).json({ message: '用户不存在' });
      }

      const success = await userModel.delete(id);
      if (!success) {
        return res.status(400).json({ message: '删除失败' });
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

      try {
        // 验证用户是否存在
        const user = await userModel.findById(id);
        if (!user) {
          return res.status(404).json({ message: '用户不存在' });
        }

        // 不能修改自己的角色
        if (parseInt(id) === req.user.id) {
          return res.status(400).json({ message: '不能修改自己的角色' });
        }

        const success = await userModel.updateRole(id, role);
        if (!success) {
          return res.status(404).json({ message: '用户不存在' });
        }

        const updatedUser = await userModel.findById(id);
        res.json({
          message: '角色更新成功',
          user: updatedUser
        });
      } catch (error) {
        if (error instanceof ValidationError) {
          return res.status(400).json({ message: error.message });
        }
        throw error;
      }
    } catch (error) {
      console.error('更新用户角色错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = userController;
