const pool = require('../config/database');

const tagModel = {
  async create(name, color = '#3b82f6') {
    try {
      const [result] = await pool.query(
        'INSERT INTO tags (name, color) VALUES (?, ?)',
        [name.trim(), color]
      );
      return result.insertId;
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new Error('标签名已存在');
      }
      throw error;
    }
  },

  async findById(id) {
    const [tags] = await pool.query(
      'SELECT * FROM tags WHERE id = ?',
      [id]
    );
    return tags[0];
  },

  async findByName(name) {
    const [tags] = await pool.query(
      'SELECT * FROM tags WHERE name = ?',
      [name.trim()]
    );
    return tags[0];
  },

  async findAll() {
    const [tags] = await pool.query(
      `SELECT t.*, COUNT(bt.book_id) as book_count
       FROM tags t
       LEFT JOIN book_tags bt ON t.id = bt.tag_id
       GROUP BY t.id
       ORDER BY t.created_at ASC`
    );
    return tags;
  },

  async update(id, name, color) {
    try {
      const [result] = await pool.query(
        'UPDATE tags SET name = ?, color = ? WHERE id = ?',
        [name.trim(), color, id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new Error('标签名已存在');
      }
      throw error;
    }
  },

  async delete(id) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      
      await connection.query('DELETE FROM book_tags WHERE tag_id = ?', [id]);
      
      const [result] = await connection.query('DELETE FROM tags WHERE id = ?', [id]);
      
      await connection.commit();
      return result.affectedRows > 0;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async addTagToBook(bookId, tagId) {
    try {
      const [result] = await pool.query(
        'INSERT IGNORE INTO book_tags (book_id, tag_id) VALUES (?, ?)',
        [bookId, tagId]
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw error;
    }
  },

  async removeTagFromBook(bookId, tagId) {
    const [result] = await pool.query(
      'DELETE FROM book_tags WHERE book_id = ? AND tag_id = ?',
      [bookId, tagId]
    );
    return result.affectedRows > 0;
  },

  async getBookTags(bookId) {
    const [tags] = await pool.query(
      `SELECT t.*
       FROM tags t
       JOIN book_tags bt ON t.id = bt.tag_id
       WHERE bt.book_id = ?
       ORDER BY t.created_at ASC`,
      [bookId]
    );
    return tags;
  },

  async updateBookTags(bookId, tagIds) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      
      await connection.query('DELETE FROM book_tags WHERE book_id = ?', [bookId]);
      
      if (tagIds && tagIds.length > 0) {
        const values = tagIds.map(tagId => [bookId, tagId]);
        await connection.query(
          'INSERT IGNORE INTO book_tags (book_id, tag_id) VALUES ?',
          [values]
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

  async getBooksByTag(tagId, options = {}) {
    const { page = 1, limit = 10 } = options;
    const offset = (page - 1) * limit;

    const [books] = await pool.query(
      `SELECT b.*, c.name as category_name
       FROM books b
       JOIN book_tags bt ON b.id = bt.book_id
       LEFT JOIN categories c ON b.category_id = c.id
       WHERE bt.tag_id = ?
       ORDER BY b.average_rating DESC, b.rating_count DESC
       LIMIT ? OFFSET ?`,
      [tagId, limit, offset]
    );
    return books;
  },

  async getBooksByTagCount(tagId) {
    const [result] = await pool.query(
      `SELECT COUNT(*) as count
       FROM books b
       JOIN book_tags bt ON b.id = bt.book_id
       WHERE bt.tag_id = ?`,
      [tagId]
    );
    return result[0].count;
  },

  async getPopularTags(limit = 10) {
    const [tags] = await pool.query(
      `SELECT t.*, COUNT(bt.book_id) as book_count
       FROM tags t
       LEFT JOIN book_tags bt ON t.id = bt.tag_id
       GROUP BY t.id
       ORDER BY book_count DESC, t.created_at ASC
       LIMIT ?`,
      [limit]
    );
    return tags;
  }
};

module.exports = tagModel;
