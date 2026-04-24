const pool = require('../config/database');

const categoryModel = {
  // 创建分类
  async create(name, description) {
    try {
      const [result] = await pool.query(
        'INSERT INTO categories (name, description) VALUES (?, ?)',
        [name, description]
      );
      return result.insertId;
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new Error('分类名称已存在');
      }
      throw error;
    }
  },

  // 根据ID查找分类
  async findById(id) {
    const [categories] = await pool.query(
      'SELECT * FROM categories WHERE id = ?',
      [id]
    );
    return categories[0];
  },

  // 根据名称查找分类
  async findByName(name) {
    const [categories] = await pool.query(
      'SELECT * FROM categories WHERE name = ?',
      [name]
    );
    return categories[0];
  },

  // 获取所有分类
  async findAll() {
    const [categories] = await pool.query(
      'SELECT * FROM categories ORDER BY created_at'
    );
    return categories;
  },

  // 更新分类
  async update(id, updates) {
    const allowedFields = ['name', 'description'];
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
    try {
      const [result] = await pool.query(
        `UPDATE categories SET ${setClauses.join(', ')} WHERE id = ?`,
        values
      );
      return result.affectedRows > 0;
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new Error('分类名称已存在');
      }
      throw error;
    }
  },

  // 删除分类
  async delete(id) {
    const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  // 获取分类下的图书数量
  async getBookCount(categoryId) {
    const [result] = await pool.query(
      'SELECT COUNT(*) as count FROM books WHERE category_id = ?',
      [categoryId]
    );
    return result[0].count;
  }
};

module.exports = categoryModel;
