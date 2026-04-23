const pool = require('../config/database');

const recommendationModel = {
  async create(userId, bookId, score, reason) {
    const [result] = await pool.query(
      'INSERT INTO recommendations (user_id, book_id, score, reason) VALUES (?, ?, ?, ?)',
      [userId, bookId, score, reason]
    );
    return result.insertId;
  },

  async batchCreate(userId, recommendations) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      await connection.query(
        'DELETE FROM recommendations WHERE user_id = ?',
        [userId]
      );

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

  async generateCollaborativeRecommendations(userId, limit = 10) {
    const [userRatings] = await pool.query(
      'SELECT book_id, rating FROM ratings WHERE user_id = ?',
      [userId]
    );

    if (userRatings.length === 0) {
      return [];
    }

    const ratedBookIds = userRatings.map(r => r.book_id);
    const ratedBookIdsStr = ratedBookIds.map(() => '?').join(',');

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
      reason: `根据协同过滤推荐，有 ${book.like_count} 位兴趣相似的用户喜欢这本书`,
      ...book
    }));
  },

  async generateCategoryBasedRecommendations(userId, limit = 10) {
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

  async generateFavoriteBasedRecommendations(userId, limit = 10) {
    const [userFavorites] = await pool.query(
      `SELECT f.book_id, b.category_id
       FROM favorites f
       JOIN books b ON f.book_id = b.id
       WHERE f.user_id = ?`,
      [userId]
    );

    if (userFavorites.length === 0) {
      return [];
    }

    const favoriteCategoryIds = userFavorites
      .map(f => f.category_id)
      .filter(id => id !== null);

    if (favoriteCategoryIds.length === 0) {
      return [];
    }

    const favoriteBookIds = userFavorites.map(f => f.book_id);

    const categoryIdsStr = favoriteCategoryIds.map(() => '?').join(',');
    const bookIdsStr = favoriteBookIds.map(() => '?').join(',');

    const [recommendedBooks] = await pool.query(
      `SELECT 
        b.id as book_id,
        b.title,
        b.author,
        b.cover_image,
        b.average_rating,
        c.name as category_name
       FROM books b
       JOIN categories c ON b.category_id = c.id
       WHERE b.category_id IN (${categoryIdsStr})
         AND b.id NOT IN (${bookIdsStr})
       ORDER BY b.average_rating DESC, b.rating_count DESC
       LIMIT ?`,
      [...favoriteCategoryIds, ...favoriteBookIds, limit]
    );

    return recommendedBooks.map(book => ({
      bookId: book.book_id,
      score: book.average_rating || 0,
      reason: `根据您的收藏偏好推荐，属于 ${book.category_name} 分类`,
      ...book
    }));
  },

  async generateTagBasedRecommendations(userId, limit = 10) {
    const [userTagBooks] = await pool.query(
      `SELECT DISTINCT bt.tag_id, t.name, COUNT(*) as tag_count
       FROM book_tags bt
       JOIN tags t ON bt.tag_id = t.id
       JOIN ratings r ON bt.book_id = r.book_id
       WHERE r.user_id = ? AND r.rating >= 4
       GROUP BY bt.tag_id, t.name
       ORDER BY tag_count DESC
       LIMIT 5`,
      [userId]
    );

    if (userTagBooks.length === 0) {
      return [];
    }

    const tagIds = userTagBooks.map(t => t.tag_id);
    const tagIdsStr = tagIds.map(() => '?').join(',');

    const [userRatings] = await pool.query(
      'SELECT book_id FROM ratings WHERE user_id = ?',
      [userId]
    );
    const ratedBookIds = userRatings.map(r => r.book_id);

    let query = `
      SELECT DISTINCT
        b.id as book_id,
        b.title,
        b.author,
        b.cover_image,
        b.average_rating,
        c.name as category_name,
        GROUP_CONCAT(DISTINCT t.name SEPARATOR ', ') as tags
      FROM books b
      JOIN book_tags bt ON b.id = bt.book_id
      JOIN tags t ON bt.tag_id = t.id
      LEFT JOIN categories c ON b.category_id = c.id
      WHERE bt.tag_id IN (${tagIdsStr})
    `;

    let values = [...tagIds];

    if (ratedBookIds.length > 0) {
      const ratedBookIdsStr = ratedBookIds.map(() => '?').join(',');
      query += ` AND b.id NOT IN (${ratedBookIdsStr})`;
      values = [...values, ...ratedBookIds];
    }

    query += ' GROUP BY b.id ORDER BY b.average_rating DESC LIMIT ?';
    values.push(limit);

    const [books] = await pool.query(query, values);

    return books.map(book => ({
      bookId: book.book_id,
      score: book.average_rating || 0,
      reason: `根据您喜欢的标签推荐，包含标签: ${book.tags}`,
      ...book
    }));
  },

  async generateHybridRecommendations(userId, limit = 10) {
    const allRecommendations = [];
    
    const collaborative = await this.generateCollaborativeRecommendations(userId, limit);
    collaborative.forEach(r => {
      r.source = 'collaborative';
      r.weight = 1.0;
      allRecommendations.push(r);
    });

    const categoryBased = await this.generateCategoryBasedRecommendations(userId, limit);
    categoryBased.forEach(r => {
      r.source = 'category';
      r.weight = 0.9;
      allRecommendations.push(r);
    });

    const favoriteBased = await this.generateFavoriteBasedRecommendations(userId, limit);
    favoriteBased.forEach(r => {
      r.source = 'favorite';
      r.weight = 0.85;
      allRecommendations.push(r);
    });

    const tagBased = await this.generateTagBasedRecommendations(userId, limit);
    tagBased.forEach(r => {
      r.source = 'tag';
      r.weight = 0.8;
      allRecommendations.push(r);
    });

    if (allRecommendations.length === 0) {
      const [popularBooks] = await pool.query(
        `SELECT b.id as book_id, b.title, b.author, b.cover_image, b.average_rating
         FROM books b
         ORDER BY b.average_rating DESC, b.rating_count DESC
         LIMIT ?`,
        [limit]
      );
      return popularBooks.map(book => ({
        bookId: book.book_id,
        score: book.average_rating || 0,
        reason: '热门图书推荐',
        source: 'popular',
        ...book
      }));
    }

    const seenBookIds = new Set();
    const uniqueRecommendations = [];
    
    allRecommendations.sort((a, b) => (b.score * b.weight) - (a.score * a.weight));

    for (const rec of allRecommendations) {
      if (!seenBookIds.has(rec.bookId) && seenBookIds.size < limit) {
        seenBookIds.add(rec.bookId);
        uniqueRecommendations.push(rec);
      }
    }

    return uniqueRecommendations;
  },

  async generateAndSaveRecommendations(userId, limit = 10) {
    const recommendations = await this.generateHybridRecommendations(userId, limit);
    
    if (recommendations.length > 0) {
      await this.batchCreate(userId, recommendations);
    }
    
    return recommendations;
  },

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
