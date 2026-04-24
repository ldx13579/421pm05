const pool = require('../config/database');

const commentModel = {
  async create(userId, bookId, content, parentId = null) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      if (parentId) {
        const [parent] = await connection.query(
          'SELECT * FROM comments WHERE id = ?',
          [parentId]
        );
        if (parent.length === 0) {
          throw new Error('父评论不存在');
        }
        if (parent[0].book_id !== parseInt(bookId)) {
          throw new Error('父评论不属于该图书');
        }
      }

      const [result] = await connection.query(
        'INSERT INTO comments (user_id, book_id, parent_id, content) VALUES (?, ?, ?, ?)',
        [userId, bookId, parentId, content]
      );

      await connection.commit();
      return result.insertId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async findById(id) {
    const [comments] = await pool.query(
      `SELECT c.*, u.username, u.nickname, u.avatar, b.title,
       (SELECT COUNT(*) FROM comment_likes WHERE comment_id = c.id) as like_count,
       (SELECT COUNT(*) FROM comments WHERE parent_id = c.id) as reply_count
       FROM comments c
       JOIN users u ON c.user_id = u.id
       JOIN books b ON c.book_id = b.id
       WHERE c.id = ?`,
      [id]
    );
    return comments[0];
  },

  async getBookComments(bookId, options = {}) {
    const { 
      page = 1, 
      limit = 10,
      includeHidden = false,
      parentId = null
    } = options;

    const offset = (page - 1) * limit;
    let whereClauses = ['c.book_id = ?'];
    let values = [bookId];

    if (!includeHidden) {
      whereClauses.push('c.is_visible = TRUE');
    }

    if (parentId === null) {
      whereClauses.push('c.parent_id IS NULL');
    } else {
      whereClauses.push('c.parent_id = ?');
      values.push(parentId);
    }

    const [comments] = await pool.query(
      `SELECT c.*, u.username, u.nickname, u.avatar,
       (SELECT COUNT(*) FROM comment_likes WHERE comment_id = c.id) as like_count
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE ${whereClauses.join(' AND ')}
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );

    return comments;
  },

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

  async getReplies(commentId, options = {}) {
    const { page = 1, limit = 10 } = options;
    const offset = (page - 1) * limit;

    const [replies] = await pool.query(
      `SELECT c.*, u.username, u.nickname, u.avatar,
       (SELECT COUNT(*) FROM comment_likes WHERE comment_id = c.id) as like_count
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.parent_id = ? AND c.is_visible = TRUE
       ORDER BY c.created_at ASC
       LIMIT ? OFFSET ?`,
      [commentId, limit, offset]
    );

    return replies;
  },

  async getRepliesCount(commentId) {
    const [result] = await pool.query(
      'SELECT COUNT(*) as count FROM comments WHERE parent_id = ? AND is_visible = TRUE',
      [commentId]
    );
    return result[0].count;
  },

  async update(id, content) {
    const [result] = await pool.query(
      'UPDATE comments SET content = ? WHERE id = ?',
      [content, id]
    );
    return result.affectedRows > 0;
  },

  async delete(id) {
    const [result] = await pool.query('DELETE FROM comments WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  async toggleVisibility(id, isVisible) {
    const [result] = await pool.query(
      'UPDATE comments SET is_visible = ? WHERE id = ?',
      [isVisible, id]
    );
    return result.affectedRows > 0;
  },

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
      `SELECT c.*, u.username, u.nickname, u.avatar, b.title,
       (SELECT COUNT(*) FROM comment_likes WHERE comment_id = c.id) as like_count,
       (SELECT COUNT(*) FROM comments WHERE parent_id = c.id) as reply_count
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

  async getTotalCount(options = {}) {
    const { keyword, userId, bookId } = options;
    let whereClauses = [];
    let values = [];

    if (keyword) {
      whereClauses.push('content LIKE ?');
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
  },

  async getUserComments(userId, limit = 20, offset = 0) {
    const [comments] = await pool.query(
      `SELECT c.*, b.title, b.author, b.cover_image,
       (SELECT COUNT(*) FROM comment_likes WHERE comment_id = c.id) as like_count,
       (SELECT COUNT(*) FROM comments WHERE parent_id = c.id) as reply_count
       FROM comments c
       JOIN books b ON c.book_id = b.id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    return comments;
  },

  async likeComment(userId, commentId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [existing] = await connection.query(
        'SELECT * FROM comment_likes WHERE user_id = ? AND comment_id = ?',
        [userId, commentId]
      );

      if (existing.length > 0) {
        await connection.rollback();
        return { liked: false, message: '已点赞' };
      }

      const [comment] = await connection.query(
        'SELECT id FROM comments WHERE id = ?',
        [commentId]
      );
      if (comment.length === 0) {
        await connection.rollback();
        return { liked: false, message: '评论不存在' };
      }

      await connection.query(
        'INSERT INTO comment_likes (user_id, comment_id) VALUES (?, ?)',
        [userId, commentId]
      );

      await connection.query(
        'UPDATE comments SET like_count = like_count + 1 WHERE id = ?',
        [commentId]
      );

      await connection.commit();
      return { liked: true, message: '点赞成功' };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async unlikeComment(userId, commentId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [existing] = await connection.query(
        'SELECT * FROM comment_likes WHERE user_id = ? AND comment_id = ?',
        [userId, commentId]
      );

      if (existing.length === 0) {
        await connection.rollback();
        return { unliked: false, message: '未点赞' };
      }

      await connection.query(
        'DELETE FROM comment_likes WHERE user_id = ? AND comment_id = ?',
        [userId, commentId]
      );

      await connection.query(
        'UPDATE comments SET like_count = GREATEST(0, like_count - 1) WHERE id = ?',
        [commentId]
      );

      await connection.commit();
      return { unliked: true, message: '取消点赞成功' };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async isLiked(userId, commentId) {
    const [likes] = await pool.query(
      'SELECT * FROM comment_likes WHERE user_id = ? AND comment_id = ?',
      [userId, commentId]
    );
    return likes.length > 0;
  },

  async getLikeCount(commentId) {
    const [result] = await pool.query(
      'SELECT COUNT(*) as count FROM comment_likes WHERE comment_id = ?',
      [commentId]
    );
    return result[0].count;
  },

  async getLikedComments(userId, options = {}) {
    const { page = 1, limit = 20 } = options;
    const offset = (page - 1) * limit;

    const [comments] = await pool.query(
      `SELECT c.*, u.username, u.nickname, u.avatar, b.title, b.author, b.cover_image,
       (SELECT COUNT(*) FROM comment_likes WHERE comment_id = c.id) as like_count
       FROM comment_likes cl
       JOIN comments c ON cl.comment_id = c.id
       JOIN users u ON c.user_id = u.id
       JOIN books b ON c.book_id = b.id
       WHERE cl.user_id = ? AND c.is_visible = TRUE
       ORDER BY cl.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    return comments;
  }
};

module.exports = commentModel;
