const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const userModel = {
  // 注册新用户
  async create(username, email, password, nickname) {
    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, email, password, nickname) VALUES (?, ?, ?, ?)',
      [username, email, hashedPassword, nickname || username]
    );
    return result.insertId;
  },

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
    const [users] = await pool.query(
      'SELECT id, username, email, nickname, avatar, bio, role, created_at FROM users WHERE email = ?',
      [email]
    );
    return users[0];
  },

  // 检查用户名是否存在
  async usernameExists(username) {
    const [users] = await pool.query(
      'SELECT COUNT(*) as count FROM users WHERE username = ?',
      [username]
    );
    return users[0].count > 0;
  },

  // 检查邮箱是否存在
  async emailExists(email) {
    const [users] = await pool.query(
      'SELECT COUNT(*) as count FROM users WHERE email = ?',
      [email]
    );
    return users[0].count > 0;
  },

  // 更新用户信息
  async update(id, updates) {
    const allowedFields = ['nickname', 'avatar', 'bio', 'email'];
    const setClauses = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        setClauses.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (setClauses.length === 0) {
      return false;
    }

    values.push(id);
    const [result] = await pool.query(
      `UPDATE users SET ${setClauses.join(', ')} WHERE id = ?`,
      values
    );
    return result.affectedRows > 0;
  },

  // 更新密码
  async updatePassword(id, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const [result] = await pool.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, id]
    );
    return result.affectedRows > 0;
  },

  // 验证密码
  async verifyPassword(user, password) {
    return bcrypt.compare(password, user.password);
  },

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
      return false;
    }
    const [result] = await pool.query(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, id]
    );
    return result.affectedRows > 0;
  }
};

module.exports = userModel;
