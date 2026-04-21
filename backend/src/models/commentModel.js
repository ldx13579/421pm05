const pool = require('../config/database');

const commentModel = {
  // 创建评论
  async create(userId, bookId, content) {
    const [result] = await pool.query(
      'INSERT INTO comments (user_id, book_id, content) VALUES (?, ?, ?)',
      [userId, bookId, content]
    );
    return result.insertId;
  },

  // 根据ID查找评论
  async findById(id) {
    const [comments] = await pool.query(
      `SELECT c.*, u.username, u.nickname, u.avatar, b.title
       FROM comments c
       JOIN users u ON c.user_id = u.id
       JOIN books b ON c.book_id = b.id
       WHERE c.id = ?`,
      [id]
    );
    return comments[0];
  },

  // 获取图书的评论列表
  async getBookComments(bookId, options = {}) {
    const { 
      page = 1, 
      limit = 10,
      includeHidden = false
    } = options;

    const offset = (page - 1) * limit;
    let whereClauses = ['c.book_id = ?'];
    let values = [bookId];

    if (!includeHidden) {
      whereClauses.push('c.is_visible = TRUE');
    }

    const [comments] = await pool.query(
      `SELECT c.*, u.username, u.nickname, u.avatar
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE ${whereClauses.join(' AND ')}
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );
    return comments;
  },

  // 获取图书评论总数
  async getBookCommentsCount(bookId, includeHidden = false) {
    let whereClauses = ['book_id = ?'];
    let values = [bookId];

    if (!includeHidden) {
      whereClauses.push('is_visible = TRUE');
    }

    const [result] = await pool.query(
      `SELECT COUNT(*) as count FROM comments WHERE ${whereClauses.join(' AND ')}`,
      values
    );
    return result[0].count;
  },

  // 获取用户的评论列表
  async getUserComments(userId, limit = 20, offset = 0) {
    const [comments] = await pool.query(
      `SELECT c.*, b.title, b.author, b.cover_image
       FROM comments c
       JOIN books b ON c.book_id = b.id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    return comments;
  },

  // 更新评论内容
  async update(id, content) {
    const [result] = await pool.query(
      'UPDATE comments SET content = ? WHERE id = ?',
      [content, id]
    );
    return result.affectedRows > 0;
  },

  // 删除评论
  async delete(id) {
    const [result] = await pool.query('DELETE FROM comments WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  // 隐藏/显示评论（管理员用）
  async toggleVisibility(id, isVisible) {
    const [result] = await pool.query(
      'UPDATE comments SET is_visible = ? WHERE id = ?',
      [isVisible, id]
    );
    return result.affectedRows > 0;
  },

  // 获取所有评论（管理员用）
  async findAll(options = {}) {
    const { 
      page = 1, 
      limit = 20,
      keyword,
      userId,
      bookId
    } = options;

    const offset = (page - 1) * limit;
    let whereClauses = [];
    let values = [];

    if (keyword) {
      whereClauses.push('(c.content LIKE ? OR u.username LIKE ? OR b.title LIKE ?)');
      values.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    if (userId) {
      whereClauses.push('c.user_id = ?');
      values.push(userId);
    }

    if (bookId) {
      whereClauses.push('c.book_id = ?');
      values.push(bookId);
    }

    const whereSQL = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const [comments] = await pool.query(
      `SELECT c.*, u.username, u.nickname, u.avatar, b.title
       FROM comments c
       JOIN users u ON c.user_id = u.id
       JOIN books b ON c.book_id = b.id
       ${whereSQL}
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );
    return comments;
  },

  // 获取评论总数（管理员用）
  async getTotalCount(options = {}) {
    const { keyword, userId, bookId } = options;
    let whereClauses = [];
    let values = [];

    if (keyword) {
      whereClauses.push('(content LIKE ?)');
      values.push(`%${keyword}%`);
    }

    if (userId) {
      whereClauses.push('user_id = ?');
      values.push(userId);
    }

    if (bookId) {
      whereClauses.push('book_id = ?');
      values.push(bookId);
    }

    const whereSQL = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const [result] = await pool.query(
      `SELECT COUNT(*) as count FROM comments ${whereSQL}`,
      values
    );
    return result[0].count;
  }
};

module.exports = commentModel;
