const pool = require('../config/database');

const bookModel = {
  // 创建图书
  async create(bookData) {
    const { title, author, publisher, publish_date, isbn, category_id, description, cover_image, pages } = bookData;
    const [result] = await pool.query(
      'INSERT INTO books (title, author, publisher, publish_date, isbn, category_id, description, cover_image, pages) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [title, author, publisher, publish_date, isbn, category_id, description, cover_image, pages]
    );
    return result.insertId;
  },

  // 根据ID查找图书
  async findById(id) {
    const [books] = await pool.query(
      `SELECT b.*, c.name as category_name 
       FROM books b 
       LEFT JOIN categories c ON b.category_id = c.id 
       WHERE b.id = ?`,
      [id]
    );
    return books[0];
  },

  // 获取图书列表（带分页）
  async findAll(options = {}) {
    const { 
      page = 1, 
      limit = 10, 
      category_id, 
      keyword,
      sortBy = 'created_at',
      sortOrder = 'DESC'
    } = options;

    const offset = (page - 1) * limit;
    let whereClauses = [];
    let values = [];

    if (category_id) {
      whereClauses.push('b.category_id = ?');
      values.push(category_id);
    }

    if (keyword) {
      whereClauses.push('(b.title LIKE ? OR b.author LIKE ?)');
      values.push(`%${keyword}%`, `%${keyword}%`);
    }

    const whereSQL = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const validSortColumns = ['created_at', 'title', 'average_rating', 'rating_count'];
    const validSortOrders = ['ASC', 'DESC'];
    const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
    const order = validSortOrders.includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';

    const [books] = await pool.query(
      `SELECT b.*, c.name as category_name 
       FROM books b 
       LEFT JOIN categories c ON b.category_id = c.id 
       ${whereSQL} 
       ORDER BY b.${sortColumn} ${order} 
       LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );
    return books;
  },

  // 获取图书总数
  async getCount(options = {}) {
    const { category_id, keyword } = options;
    let whereClauses = [];
    let values = [];

    if (category_id) {
      whereClauses.push('category_id = ?');
      values.push(category_id);
    }

    if (keyword) {
      whereClauses.push('(title LIKE ? OR author LIKE ?)');
      values.push(`%${keyword}%`, `%${keyword}%`);
    }

    const whereSQL = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const [result] = await pool.query(
      `SELECT COUNT(*) as count FROM books ${whereSQL}`,
      values
    );
    return result[0].count;
  },

  // 更新图书信息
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

  // 删除图书
  async delete(id) {
    const [result] = await pool.query('DELETE FROM books WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  // 更新图书评分统计
  async updateRatingStats(bookId) {
    // 计算平均评分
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

  // 获取热门图书（根据评分和评论数）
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

  // 获取最新图书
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
  }
};

module.exports = bookModel;
