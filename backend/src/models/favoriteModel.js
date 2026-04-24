const pool = require('../config/database');

const favoriteModel = {
  // 添加收藏
  async add(userId, bookId) {
    try {
      const [result] = await pool.query(
        'INSERT INTO favorites (user_id, book_id) VALUES (?, ?)',
        [userId, bookId]
      );
      return result.insertId;
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new Error('已收藏该图书');
      }
      throw error;
    }
  },

  // 移除收藏
  async remove(userId, bookId) {
    const [result] = await pool.query(
      'DELETE FROM favorites WHERE user_id = ? AND book_id = ?',
      [userId, bookId]
    );
    return result.affectedRows > 0;
  },

  // 检查是否已收藏
  async isFavorited(userId, bookId) {
    const [favorites] = await pool.query(
      'SELECT * FROM favorites WHERE user_id = ? AND book_id = ?',
      [userId, bookId]
    );
    return favorites.length > 0;
  },

  // 获取用户的收藏列表
  async getUserFavorites(userId, limit = 20, offset = 0) {
    const [favorites] = await pool.query(
      `SELECT f.*, b.title, b.author, b.cover_image, b.average_rating, c.name as category_name
       FROM favorites f
       JOIN books b ON f.book_id = b.id
       LEFT JOIN categories c ON b.category_id = c.id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    return favorites;
  },

  // 获取用户收藏总数
  async getUserFavoritesCount(userId) {
    const [result] = await pool.query(
      'SELECT COUNT(*) as count FROM favorites WHERE user_id = ?',
      [userId]
    );
    return result[0].count;
  },

  // 获取图书被收藏次数
  async getBookFavoritesCount(bookId) {
    const [result] = await pool.query(
      'SELECT COUNT(*) as count FROM favorites WHERE book_id = ?',
      [bookId]
    );
    return result[0].count;
  }
};

module.exports = favoriteModel;
