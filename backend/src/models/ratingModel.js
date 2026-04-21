const pool = require('../config/database');

const ratingModel = {
  // 添加或更新评分
  async upsert(userId, bookId, rating) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // 检查是否已存在评分
      const [existing] = await connection.query(
        'SELECT * FROM ratings WHERE user_id = ? AND book_id = ?',
        [userId, bookId]
      );

      if (existing.length > 0) {
        // 更新评分
        await connection.query(
          'UPDATE ratings SET rating = ? WHERE user_id = ? AND book_id = ?',
          [rating, userId, bookId]
        );
      } else {
        // 插入新评分
        await connection.query(
          'INSERT INTO ratings (user_id, book_id, rating) VALUES (?, ?, ?)',
          [userId, bookId, rating]
        );
      }

      await connection.commit();
      return true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  // 获取用户对图书的评分
  async getUserRating(userId, bookId) {
    const [ratings] = await pool.query(
      'SELECT * FROM ratings WHERE user_id = ? AND book_id = ?',
      [userId, bookId]
    );
    return ratings[0];
  },

  // 获取图书的所有评分
  async getBookRatings(bookId, limit = 20, offset = 0) {
    const [ratings] = await pool.query(
      `SELECT r.*, u.username, u.nickname, u.avatar
       FROM ratings r
       JOIN users u ON r.user_id = u.id
       WHERE r.book_id = ?
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [bookId, limit, offset]
    );
    return ratings;
  },

  // 获取图书评分统计
  async getBookRatingStats(bookId) {
    const [stats] = await pool.query(
      `SELECT 
        AVG(rating) as average_rating,
        COUNT(*) as total_ratings,
        SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as count_1,
        SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as count_2,
        SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as count_3,
        SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) as count_4,
        SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) as count_5
       FROM ratings 
       WHERE book_id = ?`,
      [bookId]
    );
    return stats[0];
  },

  // 删除评分
  async delete(userId, bookId) {
    const [result] = await pool.query(
      'DELETE FROM ratings WHERE user_id = ? AND book_id = ?',
      [userId, bookId]
    );
    return result.affectedRows > 0;
  },

  // 获取用户的所有评分
  async getUserRatings(userId, limit = 20, offset = 0) {
    const [ratings] = await pool.query(
      `SELECT r.*, b.title, b.author, b.cover_image
       FROM ratings r
       JOIN books b ON r.book_id = b.id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    return ratings;
  }
};

module.exports = ratingModel;
