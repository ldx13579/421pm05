const pool = require('../config/database');
const bcrypt = require('bcryptjs');

// ==================== 验证辅助函数 ====================

/**
 * 验证邮箱格式
 */
const isValidEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

/**
 * 验证昵称格式
 * 规则：1-50个字符，不能为空字符串
 */
const isValidNickname = (nickname) => {
  if (!nickname || typeof nickname !== 'string') return false;
  const trimmed = nickname.trim();
  return trimmed.length >= 1 && trimmed.length <= 50;
};

/**
 * 验证密码长度
 * 规则：至少6个字符
 */
const isValidPassword = (password) => {
  if (!password || typeof password !== 'string') return false;
  return password.length >= 6;
};

/**
 * 验证 URL 格式（用于 avatar）
 * 可选字段，但如果提供了应该是有效的
 */
const isValidUrl = (url) => {
  if (!url || typeof url !== 'string') return true; // 允许为空
  if (url.trim() === '') return true; // 允许空字符串
  
  try {
    new URL(url.trim());
    return true;
  } catch {
    return false;
  }
};

/**
 * 清理输入值（去除首尾空格）
 */
const sanitizeValue = (value) => {
  if (typeof value === 'string') {
    return value.trim();
  }
  return value;
};

// ==================== 自定义错误类 ====================

class ValidationError extends Error {
  constructor(message, field = null) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
    this.statusCode = 400;
  }
}

const userModel = {
  // ==================== 注册相关 ====================

  // 注册新用户
  async create(username, email, password, nickname) {
    // 输入清理
    const cleanUsername = sanitizeValue(username);
    const cleanEmail = sanitizeValue(email);
    const cleanNickname = nickname ? sanitizeValue(nickname) : cleanUsername;

    // 基础验证
    if (!cleanUsername || cleanUsername.length < 3) {
      throw new ValidationError('用户名至少需要3个字符', 'username');
    }

    if (!isValidEmail(cleanEmail)) {
      throw new ValidationError('请输入有效的邮箱地址', 'email');
    }

    if (!isValidPassword(password)) {
      throw new ValidationError('密码至少需要6个字符', 'password');
    }

    // 唯一性验证 - 用户名
    if (await this.usernameExists(cleanUsername)) {
      throw new ValidationError('用户名已存在', 'username');
    }

    // 唯一性验证 - 邮箱
    if (await this.emailExists(cleanEmail)) {
      throw new ValidationError('邮箱已被注册', 'email');
    }

    // 唯一性验证 - 昵称（如果提供了）
    if (cleanNickname && await this.nicknameExists(cleanNickname)) {
      throw new ValidationError('昵称已被使用，请使用其他昵称', 'nickname');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, email, password, nickname) VALUES (?, ?, ?, ?)',
      [cleanUsername, cleanEmail, hashedPassword, cleanNickname]
    );
    return result.insertId;
  },

  // ==================== 查询相关 ====================

  // 根据ID查找用户
  async findById(id) {
    const [users] = await pool.query(
      'SELECT id, username, email, nickname, avatar, bio, role, created_at FROM users WHERE id = ?',
      [id]
    );
    return users[0];
  },

  // 根据用户名查找用户（包含密码，用于登录）
  async findByUsernameWithPassword(username) {
    const [users] = await pool.query(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );
    return users[0];
  },

  // 根据邮箱查找用户
  async findByEmail(email) {
    const cleanEmail = sanitizeValue(email);
    const [users] = await pool.query(
      'SELECT id, username, email, nickname, avatar, bio, role, created_at FROM users WHERE email = ?',
      [cleanEmail]
    );
    return users[0];
  },

  // ==================== 唯一性检查 ====================

  // 检查用户名是否存在
  async usernameExists(username) {
    const cleanUsername = sanitizeValue(username);
    const [users] = await pool.query(
      'SELECT COUNT(*) as count FROM users WHERE username = ?',
      [cleanUsername]
    );
    return users[0].count > 0;
  },

  // 检查邮箱是否存在
  async emailExists(email) {
    const cleanEmail = sanitizeValue(email);
    const [users] = await pool.query(
      'SELECT COUNT(*) as count FROM users WHERE email = ?',
      [cleanEmail]
    );
    return users[0].count > 0;
  },

  // 检查昵称是否存在（支持排除当前用户，用于更新场景）
  async nicknameExists(nickname, excludeUserId = null) {
    const cleanNickname = sanitizeValue(nickname);
    if (!cleanNickname) return false; // 空昵称不算存在

    let query = 'SELECT COUNT(*) as count FROM users WHERE nickname = ?';
    const params = [cleanNickname];

    if (excludeUserId) {
      query += ' AND id != ?';
      params.push(excludeUserId);
    }

    const [users] = await pool.query(query, params);
    return users[0].count > 0;
  },

  // 检查邮箱是否被其他用户使用（用于更新场景）
  async emailExistsForOtherUser(email, currentUserId) {
    const cleanEmail = sanitizeValue(email);
    const [users] = await pool.query(
      'SELECT COUNT(*) as count FROM users WHERE email = ? AND id != ?',
      [cleanEmail, currentUserId]
    );
    return users[0].count > 0;
  },

  // ==================== 更新相关 ====================

  /**
   * 更新用户信息
   * @param {number} id - 用户ID
   * @param {object} updates - 更新字段对象
   * @param {number} currentUserId - 当前操作用户ID（用于权限校验，可选）
   * @returns {object} 返回 { success: boolean, user: object } 或抛出错误
   */
  async update(id, updates, currentUserId = null) {
    // 1. 验证用户是否存在
    const existingUser = await this.findById(id);
    if (!existingUser) {
      throw new ValidationError('用户不存在', 'id');
    }

    // 2. 收集允许的字段并进行清理和验证
    const allowedFields = ['nickname', 'avatar', 'bio', 'email'];
    const setClauses = [];
    const values = [];
    const validationErrors = [];

    // 3. 逐个处理每个字段，进行严格验证
    for (const [key, rawValue] of Object.entries(updates)) {
      if (!allowedFields.includes(key)) continue;

      const value = sanitizeValue(rawValue);

      // ========== 字段特定验证 ==========
      switch (key) {
        case 'nickname':
          // 空值不更新（保持原值），但如果提供了空字符串则无效
          if (value === undefined || value === null) continue;
          
          if (value === '') {
            validationErrors.push({ field: 'nickname', message: '昵称不能为空' });
            continue;
          }

          if (!isValidNickname(value)) {
            validationErrors.push({ field: 'nickname', message: '昵称长度应在1-50个字符之间' });
            continue;
          }

          // 检查昵称唯一性（排除自己）
          if (await this.nicknameExists(value, id)) {
            validationErrors.push({ field: 'nickname', message: '昵称已被其他用户使用' });
            continue;
          }

          setClauses.push('nickname = ?');
          values.push(value);
          break;

        case 'email':
          // 空值不更新
          if (!value) continue;

          if (!isValidEmail(value)) {
            validationErrors.push({ field: 'email', message: '请输入有效的邮箱地址' });
            continue;
          }

          // 检查邮箱是否被其他用户使用
          if (await this.emailExistsForOtherUser(value, id)) {
            validationErrors.push({ field: 'email', message: '该邮箱已被其他账户使用' });
            continue;
          }

          setClauses.push('email = ?');
          values.push(value);
          break;

        case 'avatar':
          // 允许为空，但如果提供了应该是有效的URL
          if (value && !isValidUrl(value)) {
            validationErrors.push({ field: 'avatar', message: '头像URL格式不正确' });
            continue;
          }

          setClauses.push('avatar = ?');
          values.push(value || null);
          break;

        case 'bio':
          // 简介没有严格限制，但不能是无效类型
          if (value !== undefined && value !== null && typeof value !== 'string') {
            validationErrors.push({ field: 'bio', message: '个人简介格式不正确' });
            continue;
          }

          setClauses.push('bio = ?');
          values.push(value || null);
          break;
      }
    }

    // 4. 检查验证错误
    if (validationErrors.length > 0) {
      const error = new ValidationError(validationErrors[0].message, validationErrors[0].field);
      error.details = validationErrors;
      throw error;
    }

    // 5. 检查是否有可更新的字段
    if (setClauses.length === 0) {
      // 没有可更新的字段，不视为错误，但返回 false
      return {
        success: false,
        user: existingUser,
        message: '没有需要更新的字段'
      };
    }

    // 6. 执行更新
    values.push(id);
    const [result] = await pool.query(
      `UPDATE users SET ${setClauses.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      throw new Error('更新失败，请稍后重试');
    }

    // 7. 返回更新后的用户信息
    const updatedUser = await this.findById(id);
    return {
      success: true,
      user: updatedUser,
      message: '更新成功'
    };
  },

  // ==================== 密码相关 ====================

  /**
   * 更新密码
   * @param {number} id - 用户ID
   * @param {string} newPassword - 新密码
   * @param {string} currentPassword - 当前密码（可选，如果提供会进行比对校验）
   * @returns {boolean}
   */
  async updatePassword(id, newPassword, currentPassword = null) {
    // 1. 验证用户存在
    const user = await this.findByUsernameWithPassword(
      (await this.findById(id))?.username
    );
    
    if (!user) {
      throw new ValidationError('用户不存在', 'id');
    }

    // 2. 验证新密码格式
    if (!isValidPassword(newPassword)) {
      throw new ValidationError('新密码至少需要6个字符', 'newPassword');
    }

    // 3. 如果提供了当前密码，验证新旧密码是否相同
    if (currentPassword) {
      // 先验证当前密码是否正确
      const isCurrentValid = await bcrypt.compare(currentPassword, user.password);
      if (!isCurrentValid) {
        throw new ValidationError('当前密码不正确', 'currentPassword');
      }

      // 验证新旧密码是否相同（使用 bcrypt 比对）
      const isSameAsOld = await bcrypt.compare(newPassword, user.password);
      if (isSameAsOld) {
        throw new ValidationError('新密码不能与旧密码相同', 'newPassword');
      }
    }

    // 4. 密码加密
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // 5. 执行更新
    const [result] = await pool.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, id]
    );

    return result.affectedRows > 0;
  },

  // 验证密码
  async verifyPassword(user, password) {
    if (!user || !password) return false;
    return bcrypt.compare(password, user.password);
  },

  // ==================== 管理员相关 ====================

  // 获取所有用户（管理员用）
  async findAll(limit = 20, offset = 0) {
    const [users] = await pool.query(
      'SELECT id, username, email, nickname, avatar, bio, role, created_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );
    return users;
  },

  // 获取用户总数
  async getCount() {
    const [result] = await pool.query('SELECT COUNT(*) as count FROM users');
    return result[0].count;
  },

  // 删除用户（管理员用）
  async delete(id) {
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  // 更新用户角色
  async updateRole(id, role) {
    if (!['user', 'admin'].includes(role)) {
      throw new ValidationError('无效的角色', 'role');
    }
    const [result] = await pool.query(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, id]
    );
    return result.affectedRows > 0;
  }
};

module.exports = userModel;
module.exports.ValidationError = ValidationError;
