const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const adminModel = {
  // 根据用户名查找管理员（包含密码）
  async findByUsernameWithPassword(username) {
    const [admins] = await pool.query(
      'SELECT * FROM admins WHERE username = ?',
      [username]
    );
    return admins[0];
  },

  // 根据ID查找管理员
  async findById(id) {
    const [admins] = await pool.query(
      'SELECT id, username, email, created_at FROM admins WHERE id = ?',
      [id]
    );
    return admins[0];
  },

  // 验证密码
  async verifyPassword(admin, password) {
    return bcrypt.compare(password, admin.password);
  },

  // 更新管理员密码
  async updatePassword(id, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const [result] = await pool.query(
      'UPDATE admins SET password = ? WHERE id = ?',
      [hashedPassword, id]
    );
    return result.affectedRows > 0;
  }
};

module.exports = adminModel;
