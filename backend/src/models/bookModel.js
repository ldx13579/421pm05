const pool = require('../config/database');
const tagModel = require('./tagModel');

const bookModel = {
  async create(bookData) {
    const { title, author, publisher, publish_date, isbn, category_id, description, cover_image, pages } = bookData;
    const [result] = await pool.query(
      'INSERT INTO books (title, author, publisher, publish_date, isbn, category_id, description, cover_image, pages) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [title, author, publisher, publish_date, isbn, category_id, description, cover_image, pages]
    );
    return result.insertId;
  },

  async findById(id) {
    const [books] = await pool.query(
      `SELECT b.*, c.name as category_name 
       FROM books b 
       LEFT JOIN categories c ON b.category_id = c.id 
       WHERE b.id = ?`,
      [id]
    );
    
    if (books[0]) {
      const tags = await tagModel.getBookTags(id);
      books[0].tags = tags;
    }
    
    return books[0];
  },

  async findAll(options = {}) {
    const { 
      page = 1, 
      limit = 10, 
      category_id, 
      keyword,
      sortBy = 'created_at',
      sortOrder = 'DESC',
      tagIds,
      includeTags = false
    } = options;

    const offset = (page - 1) * limit;
    let whereClauses = [];
    let values = [];
    let joinTables = [];

    if (category_id) {
      whereClauses.push('b.category_id = ?');
      values.push(category_id);
    }

    if (keyword) {
      whereClauses.push('(b.title LIKE ? OR b.author LIKE ?)');
      values.push(`%${keyword}%`, `%${keyword}%`);
    }

    if (tagIds && Array.isArray(tagIds) && tagIds.length > 0) {
      const tagPlaceholders = tagIds.map(() => '?').join(',');
      joinTables.push(`JOIN book_tags bt ON b.id = bt.book_id`);
      whereClauses.push(`bt.tag_id IN (${tagPlaceholders})`);
      values.push(...tagIds);
    }

    const whereSQL = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const joinSQL = joinTables.length > 0 ? joinTables.join(' ') : '';
    
    const validSortColumns = ['created_at', 'title', 'average_rating', 'rating_count', 'favorite_count'];
    const validSortOrders = ['ASC', 'DESC'];
    const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
    const order = validSortOrders.includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';

    let query = `
      SELECT b.*, c.name as category_name 
      FROM books b 
      LEFT JOIN categories c ON b.category_id = c.id 
      ${joinSQL}
      ${whereSQL}
      ORDER BY b.${sortColumn} ${order}
      LIMIT ? OFFSET ?
    `;

    if (tagIds && Array.isArray(tagIds) && tagIds.length > 0) {
      query += ` GROUP BY b.id HAVING COUNT(DISTINCT bt.tag_id) = ?`;
      values.push(tagIds.length);
    }

    const [books] = await pool.query(query, [...values, limit, offset]);

    if (includeTags) {
      for (const book of books) {
        book.tags = await tagModel.getBookTags(book.id);
      }
    }

    return books;
  },

  async getCount(options = {}) {
    const { category_id, keyword, tagIds } = options;
    let whereClauses = [];
    let values = [];
    let joinTables = [];

    if (category_id) {
      whereClauses.push('category_id = ?');
      values.push(category_id);
    }

    if (keyword) {
      whereClauses.push('(title LIKE ? OR author LIKE ?)');
      values.push(`%${keyword}%`, `%${keyword}%`);
    }

    if (tagIds && Array.isArray(tagIds) && tagIds.length > 0) {
      const tagPlaceholders = tagIds.map(() => '?').join(',');
      joinTables.push(`JOIN book_tags bt ON books.id = bt.book_id`);
      whereClauses.push(`bt.tag_id IN (${tagPlaceholders})`);
      values.push(...tagIds);
    }

    const whereSQL = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const joinSQL = joinTables.length > 0 ? joinTables.join(' ') : '';

    let query = `SELECT COUNT(DISTINCT books.id) as count FROM books ${joinSQL} ${whereSQL}`;

    const [result] = await pool.query(query, values);
    return result[0].count;
  },

  async update(id, updates) {
    const allowedFields = [
      'title', 'author', 'publisher', 'publish_date', 'isbn',
      'category_id', 'description', 'cover_image', 'pages'
    ];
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
    const [result] = await pool.query(
      `UPDATE books SET ${setClauses.join(', ')} WHERE id = ?`,
      values
    );
    return result.affectedRows > 0;
  },

  async delete(id) {
    const [result] = await pool.query('DELETE FROM books WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  async updateRatingStats(bookId) {
    const [avgResult] = await pool.query(
      `SELECT AVG(rating) as avg_rating, COUNT(*) as count 
       FROM ratings 
       WHERE book_id = ?`,
      [bookId]
    );

    const averageRating = avgResult[0].avg_rating || 0;
    const ratingCount = avgResult[0].count || 0;

    await pool.query(
      'UPDATE books SET average_rating = ?, rating_count = ? WHERE id = ?',
      [parseFloat(averageRating.toFixed(2)), ratingCount, bookId]
    );
  },

  async updateFavoriteStats(bookId) {
    const [result] = await pool.query(
      'SELECT COUNT(*) as count FROM favorites WHERE book_id = ?',
      [bookId]
    );

    const favoriteCount = result[0].count || 0;

    await pool.query(
      'UPDATE books SET favorite_count = ? WHERE id = ?',
      [favoriteCount, bookId]
    );
  },

  async getPopular(limit = 10) {
    const [books] = await pool.query(
      `SELECT b.*, c.name as category_name 
       FROM books b 
       LEFT JOIN categories c ON b.category_id = c.id 
       ORDER BY b.average_rating DESC, b.rating_count DESC 
       LIMIT ?`,
      [limit]
    );
    return books;
  },

  async getLatest(limit = 10) {
    const [books] = await pool.query(
      `SELECT b.*, c.name as category_name 
       FROM books b 
       LEFT JOIN categories c ON b.category_id = c.id 
       ORDER BY b.created_at DESC 
       LIMIT ?`,
      [limit]
    );
    return books;
  },

  async getHotRanking(period = 'week', type = 'rating', limit = 20) {
    let dateCondition = '';
    let orderBy = '';
    
    if (period === 'week') {
      dateCondition = 'AND DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)';
    } else if (period === 'month') {
      dateCondition = 'AND DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)';
    }

    if (type === 'rating') {
      orderBy = 'ORDER BY total_rating DESC, rating_count DESC';
    } else if (type === 'favorite') {
      orderBy = 'ORDER BY favorite_count DESC, total_rating DESC';
    }

    const [books] = await pool.query(
      `SELECT 
        b.*, 
        c.name as category_name,
        COALESCE(SUM(r.rating), 0) as total_rating,
        COUNT(DISTINCT r.id) as rating_count,
        COALESCE(b.favorite_count, 0) as favorite_count
       FROM books b
       LEFT JOIN categories c ON b.category_id = c.id
       LEFT JOIN ratings r ON b.id = r.book_id ${dateCondition}
       GROUP BY b.id
       ${orderBy}
       LIMIT ?`,
      [limit]
    );

    return books.map(book => ({
      ...book,
      total_rating: parseFloat(book.total_rating) || 0,
      rating_count: parseInt(book.rating_count) || 0,
      favorite_count: parseInt(book.favorite_count) || 0
    }));
  },

  async getWeeklyHotByRating(limit = 20) {
    return this.getHotRanking('week', 'rating', limit);
  },

  async getWeeklyHotByFavorite(limit = 20) {
    return this.getHotRanking('week', 'favorite', limit);
  },

  async getMonthlyHotByRating(limit = 20) {
    return this.getHotRanking('month', 'rating', limit);
  },

  async getMonthlyHotByFavorite(limit = 20) {
    return this.getHotRanking('month', 'favorite', limit);
  },

  async getAllTimeRanking(type = 'rating', limit = 100) {
    let orderBy = '';
    if (type === 'rating') {
      orderBy = 'ORDER BY average_rating DESC, rating_count DESC';
    } else if (type === 'favorite') {
      orderBy = 'ORDER BY favorite_count DESC, average_rating DESC';
    }

    const [books] = await pool.query(
      `SELECT b.*, c.name as category_name
       FROM books b
       LEFT JOIN categories c ON b.category_id = c.id
       ${orderBy}
       LIMIT ?`,
      [limit]
    );

    return books;
  }
};

module.exports = bookModel;
