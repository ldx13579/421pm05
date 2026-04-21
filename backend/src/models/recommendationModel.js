const pool = require('../config/database');

const recommendationModel = {
  // 保存推荐记录
  async create(userId, bookId, score, reason) {
    const [result] = await pool.query(
      'INSERT INTO recommendations (user_id, book_id, score, reason) VALUES (?, ?, ?, ?)',
      [userId, bookId, score, reason]
    );
    return result.insertId;
  },

  // 批量保存推荐记录
  async batchCreate(userId, recommendations) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // 先删除该用户的旧推荐
      await connection.query(
        'DELETE FROM recommendations WHERE user_id = ?',
        [userId]
      );

      // 插入新推荐
      for (const rec of recommendations) {
        await connection.query(
          'INSERT INTO recommendations (user_id, book_id, score, reason) VALUES (?, ?, ?, ?)',
          [userId, rec.bookId, rec.score, rec.reason]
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

  // 获取用户的推荐列表
  async getUserRecommendations(userId, limit = 10) {
    const [recommendations] = await pool.query(
      `SELECT r.*, b.title, b.author, b.cover_image, b.average_rating, c.name as category_name
       FROM recommendations r
       JOIN books b ON r.book_id = b.id
       LEFT JOIN categories c ON b.category_id = c.id
       WHERE r.user_id = ?
       ORDER BY r.score DESC
       LIMIT ?`,
      [userId, limit]
    );
    return recommendations;
  },

  // 生成基于评分的推荐（协同过滤简化版）
  async generateRecommendations(userId, limit = 10) {
    // 1. 获取用户已评分的图书
    const [userRatings] = await pool.query(
      'SELECT book_id, rating FROM ratings WHERE user_id = ?',
      [userId]
    );

    if (userRatings.length === 0) {
      // 如果用户没有评分记录，返回热门图书
      return [];
    }

    const ratedBookIds = userRatings.map(r => r.book_id);
    const ratedBookIdsStr = ratedBookIds.map(() => '?').join(',');

    // 2. 查找喜欢相同图书的其他用户
    const [similarUsers] = await pool.query(
      `SELECT DISTINCT user_id 
       FROM ratings 
       WHERE book_id IN (${ratedBookIdsStr}) AND user_id != ?
       ORDER BY rating DESC
       LIMIT 20`,
      [...ratedBookIds, userId]
    );

    if (similarUsers.length === 0) {
      return [];
    }

    const similarUserIds = similarUsers.map(u => u.user_id);
    const similarUserIdsStr = similarUserIds.map(() => '?').join(',');

    // 3. 查找这些用户喜欢但当前用户未评分的图书
    const [recommendedBooks] = await pool.query(
      `SELECT 
        r.book_id,
        AVG(r.rating) as avg_rating,
        COUNT(*) as like_count,
        b.title,
        b.author,
        b.cover_image,
        b.average_rating,
        c.name as category_name
       FROM ratings r
       JOIN books b ON r.book_id = b.id
       LEFT JOIN categories c ON b.category_id = c.id
       WHERE r.user_id IN (${similarUserIdsStr}) 
         AND r.book_id NOT IN (${ratedBookIdsStr})
         AND r.rating >= 4
       GROUP BY r.book_id
       ORDER BY avg_rating DESC, like_count DESC
       LIMIT ?`,
      [...similarUserIds, ...ratedBookIds, limit]
    );

    return recommendedBooks.map(book => ({
      bookId: book.book_id,
      score: parseFloat(book.avg_rating),
      reason: `基于您的阅读偏好推荐，有 ${book.like_count} 位兴趣相似的用户喜欢这本书`,
      ...book
    }));
  },

  // 生成基于分类的推荐
  async generateCategoryBasedRecommendations(userId, limit = 10) {
    // 获取用户喜欢的图书分类
    const [userCategories] = await pool.query(
      `SELECT 
        b.category_id,
        COUNT(*) as book_count,
        AVG(r.rating) as avg_rating
       FROM ratings r
       JOIN books b ON r.book_id = b.id
       WHERE r.user_id = ? AND r.rating >= 4 AND b.category_id IS NOT NULL
       GROUP BY b.category_id
       ORDER BY avg_rating DESC, book_count DESC
       LIMIT 3`,
      [userId]
    );

    if (userCategories.length === 0) {
      return [];
    }

    const categoryIds = userCategories.map(c => c.category_id);
    const categoryIdsStr = categoryIds.map(() => '?').join(',');

    // 获取用户已评分的图书ID
    const [userRatings] = await pool.query(
      'SELECT book_id FROM ratings WHERE user_id = ?',
      [userId]
    );
    const ratedBookIds = userRatings.map(r => r.book_id);

    let query = `
      SELECT 
        b.id as book_id,
        b.title,
        b.author,
        b.cover_image,
        b.average_rating,
        c.name as category_name,
        c.id as category_id
      FROM books b
      JOIN categories c ON b.category_id = c.id
      WHERE b.category_id IN (${categoryIdsStr})
    `;

    let values = [...categoryIds];

    if (ratedBookIds.length > 0) {
      const ratedBookIdsStr = ratedBookIds.map(() => '?').join(',');
      query += ` AND b.id NOT IN (${ratedBookIdsStr})`;
      values = [...values, ...ratedBookIds];
    }

    query += ' ORDER BY b.average_rating DESC LIMIT ?';
    values.push(limit);

    const [books] = await pool.query(query, values);

    // 找到对应的分类偏好原因
    return books.map(book => {
      const categoryPref = userCategories.find(c => c.category_id === book.category_id);
      return {
        bookId: book.book_id,
        score: book.average_rating || 0,
        reason: categoryPref 
          ? `因为您喜欢 ${book.category_name} 类的图书，这类图书您平均评分 ${categoryPref.avg_rating.toFixed(1)} 分`
          : '基于您的阅读偏好推荐',
        ...book
      };
    });
  },

  // 获取推荐统计数据（管理员用）
  async getStats() {
    const [totalRecs] = await pool.query(
      'SELECT COUNT(*) as total FROM recommendations'
    );

    const [uniqueUsers] = await pool.query(
      'SELECT COUNT(DISTINCT user_id) as count FROM recommendations'
    );

    const [topBooks] = await pool.query(
      `SELECT 
        r.book_id,
        b.title,
        COUNT(*) as recommendation_count
       FROM recommendations r
       JOIN books b ON r.book_id = b.id
       GROUP BY r.book_id
       ORDER BY recommendation_count DESC
       LIMIT 10`
    );

    return {
      totalRecommendations: totalRecs[0].total,
      usersWithRecommendations: uniqueUsers[0].count,
      topRecommendedBooks: topBooks
    };
  }
};

module.exports = recommendationModel;
