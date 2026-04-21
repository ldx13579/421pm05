const bookModel = require('../models/bookModel');
const categoryModel = require('../models/categoryModel');
const favoriteModel = require('../models/favoriteModel');
const { validationResult } = require('express-validator');

const bookController = {
  // 获取图书列表
  async getBooks(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const category_id = req.query.category_id ? parseInt(req.query.category_id) : null;
      const keyword = req.query.keyword || '';
      const sortBy = req.query.sortBy || 'created_at';
      const sortOrder = req.query.sortOrder || 'DESC';

      const options = {
        page,
        limit,
        category_id,
        keyword,
        sortBy,
        sortOrder
      };

      const books = await bookModel.findAll(options);
      const total = await bookModel.getCount(options);

      // 如果用户已登录，检查每本书是否已被收藏
      if (req.user) {
        for (const book of books) {
          book.isFavorited = await favoriteModel.isFavorited(req.user.id, book.id);
        }
      }

      res.json({
        books,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('获取图书列表错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取单个图书详情
  async getBookById(req, res) {
    try {
      const { id } = req.params;
      const book = await bookModel.findById(id);

      if (!book) {
        return res.status(404).json({ message: '图书不存在' });
      }

      // 如果用户已登录，检查是否已收藏
      if (req.user) {
        book.isFavorited = await favoriteModel.isFavorited(req.user.id, book.id);
      }

      res.json(book);
    } catch (error) {
      console.error('获取图书详情错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取热门图书
  async getPopularBooks(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const books = await bookModel.getPopular(limit);

      // 如果用户已登录，检查每本书是否已被收藏
      if (req.user) {
        for (const book of books) {
          book.isFavorited = await favoriteModel.isFavorited(req.user.id, book.id);
        }
      }

      res.json(books);
    } catch (error) {
      console.error('获取热门图书错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取最新图书
  async getLatestBooks(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const books = await bookModel.getLatest(limit);

      // 如果用户已登录，检查每本书是否已被收藏
      if (req.user) {
        for (const book of books) {
          book.isFavorited = await favoriteModel.isFavorited(req.user.id, book.id);
        }
      }

      res.json(books);
    } catch (error) {
      console.error('获取最新图书错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员创建图书
  async createBook(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          message: '数据验证失败', 
          errors: errors.array() 
        });
      }

      const { category_id } = req.body;

      // 验证分类是否存在
      if (category_id) {
        const category = await categoryModel.findById(category_id);
        if (!category) {
          return res.status(400).json({ message: '分类不存在' });
        }
      }

      const bookId = await bookModel.create(req.body);
      const book = await bookModel.findById(bookId);

      res.status(201).json({
        message: '图书创建成功',
        book
      });
    } catch (error) {
      console.error('创建图书错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员更新图书
  async updateBook(req, res) {
    try {
      const { id } = req.params;
      const { category_id } = req.body;

      // 验证图书是否存在
      const existingBook = await bookModel.findById(id);
      if (!existingBook) {
        return res.status(404).json({ message: '图书不存在' });
      }

      // 验证分类是否存在
      if (category_id) {
        const category = await categoryModel.findById(category_id);
        if (!category) {
          return res.status(400).json({ message: '分类不存在' });
        }
      }

      const success = await bookModel.update(id, req.body);
      if (!success) {
        return res.status(400).json({ message: '更新失败' });
      }

      const book = await bookModel.findById(id);
      res.json({
        message: '图书更新成功',
        book
      });
    } catch (error) {
      console.error('更新图书错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员删除图书
  async deleteBook(req, res) {
    try {
      const { id } = req.params;

      // 验证图书是否存在
      const existingBook = await bookModel.findById(id);
      if (!existingBook) {
        return res.status(404).json({ message: '图书不存在' });
      }

      const success = await bookModel.delete(id);
      if (!success) {
        return res.status(400).json({ message: '删除失败' });
      }

      res.json({ message: '图书已删除' });
    } catch (error) {
      console.error('删除图书错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = bookController;
