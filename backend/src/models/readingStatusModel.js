const pool = require('../config/database');

const VALID_STATUSES = ['want_to_read', 'reading', 'read'];

const readingStatusModel = {
  async getStatus(userId, bookId) {
    const [statuses] = await pool.query(
      `SELECT rs.*, b.title, b.author, b.cover_image, b.pages
       FROM reading_status rs
       JOIN books b ON rs.book_id = b.id
       WHERE rs.user_id = ? AND rs.book_id = ?`,
      [userId, bookId]
    );
    return statuses[0];
  },

  async setStatus(userId, bookId, status, progress = 0) {
    if (!VALID_STATUSES.includes(status)) {
      throw new Error('无效的阅读状态');
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [existing] = await connection.query(
        'SELECT * FROM reading_status WHERE user_id = ? AND book_id = ?',
        [userId, bookId]
      );

      if (existing.length > 0) {
        await connection.query(
          'UPDATE reading_status SET status = ?, progress = ? WHERE user_id = ? AND book_id = ?',
          [status, progress, userId, bookId]
        );
      } else {
        await connection.query(
          'INSERT INTO reading_status (user_id, book_id, status, progress) VALUES (?, ?, ?, ?)',
          [userId, bookId, status, progress]
        );
      }

      await connection.commit();
      return this.getStatus(userId, bookId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async removeStatus(userId, bookId) {
    const [result] = await pool.query(
      'DELETE FROM reading_status WHERE user_id = ? AND book_id = ?',
      [userId, bookId]
    );
    return result.affectedRows > 0;
  },

  async updateProgress(userId, bookId, progress) {
    if (progress < 0) progress = 0;

    const [result] = await pool.query(
      'UPDATE reading_status SET progress = ? WHERE user_id = ? AND book_id = ?',
      [progress, userId, bookId]
    );

    if (result.affectedRows === 0) {
      return this.setStatus(userId, bookId, 'reading', progress);
    }

    return this.getStatus(userId, bookId);
  },

  async getUserReadingList(userId, status = null, options = {}) {
    const { page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    let whereClauses = ['rs.user_id = ?'];
    let values = [userId];

    if (status && VALID_STATUSES.includes(status)) {
      whereClauses.push('rs.status = ?');
      values.push(status);
    }

    const [statuses] = await pool.query(
      `SELECT rs.*, b.title, b.author, b.cover_image, b.pages, c.name as category_name
       FROM reading_status rs
       JOIN books b ON rs.book_id = b.id
       LEFT JOIN categories c ON b.category_id = c.id
       WHERE ${whereClauses.join(' AND ')}
       ORDER BY rs.updated_at DESC
       LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );

    return statuses;
  },

  async getUserReadingCount(userId, status = null) {
    let whereClauses = ['user_id = ?'];
    let values = [userId];

    if (status && VALID_STATUSES.includes(status)) {
      whereClauses.push('status = ?');
      values.push(status);
    }

    const [result] = await pool.query(
      `SELECT COUNT(*) as count FROM reading_status WHERE ${whereClauses.join(' AND ')}`,
      values
    );

    return result[0].count;
  },

  async getUserReadingStats(userId) {
    const [stats] = await pool.query(
      `SELECT 
        status,
        COUNT(*) as count
       FROM reading_status 
       WHERE user_id = ?
       GROUP BY status`,
      [userId]
    );

    const result = {
      want_to_read: 0,
      reading: 0,
      read: 0,
      total: 0
    };

    for (const stat of stats) {
      result[stat.status] = stat.count;
      result.total += stat.count;
    }

    return result;
  },

  async getBookReadingStats(bookId) {
    const [stats] = await pool.query(
      `SELECT 
        status,
        COUNT(*) as count
       FROM reading_status 
       WHERE book_id = ?
       GROUP BY status`,
      [bookId]
    );

    const result = {
      want_to_read: 0,
      reading: 0,
      read: 0,
      total: 0
    };

    for (const stat of stats) {
      result[stat.status] = stat.count;
      result.total += stat.count;
    }

    return result;
  }
};

module.exports = readingStatusModel;
