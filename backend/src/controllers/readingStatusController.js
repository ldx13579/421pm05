const readingStatusModel = require('../models/readingStatusModel');
const bookModel = require('../models/bookModel');

const VALID_STATUSES = ['want_to_read', 'reading', 'read'];

const readingStatusController = {
  async getStatus(req, res) {
    try {
      const { bookId } = req.params;
      const userId = req.user.id;

      const status = await readingStatusModel.getStatus(userId, bookId);
      
      if (!status) {
        return res.json({
          user_id: userId,
          book_id: parseInt(bookId),
          status: null,
          progress: 0
        });
      }

      res.json(status);
    } catch (error) {
      console.error('获取阅读状态错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async setStatus(req, res) {
    try {
      const { bookId } = req.params;
      const { status, progress } = req.body;
      const userId = req.user.id;

      const book = await bookModel.findById(bookId);
      if (!book) {
        return res.status(404).json({ message: '图书不存在' });
      }

      if (!status) {
        return res.status(400).json({ message: '状态不能为空' });
      }

      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ 
          message: '无效的状态值',
          validStatuses: VALID_STATUSES
        });
      }

      const result = await readingStatusModel.setStatus(
        userId, 
        bookId, 
        status, 
        progress !== undefined ? progress : 0
      );

      res.json({
        message: '阅读状态更新成功',
        data: result
      });
    } catch (error) {
      console.error('设置阅读状态错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async removeStatus(req, res) {
    try {
      const { bookId } = req.params;
      const userId = req.user.id;

      const success = await readingStatusModel.removeStatus(userId, bookId);
      
      if (!success) {
        return res.status(404).json({ message: '阅读状态不存在' });
      }

      res.json({ message: '阅读状态已移除' });
    } catch (error) {
      console.error('移除阅读状态错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async updateProgress(req, res) {
    try {
      const { bookId } = req.params;
      const { progress } = req.body;
      const userId = req.user.id;

      if (progress === undefined) {
        return res.status(400).json({ message: '进度值不能为空' });
      }

      if (typeof progress !== 'number' || progress < 0) {
        return res.status(400).json({ message: '进度值必须是大于等于0的数字' });
      }

      const book = await bookModel.findById(bookId);
      if (!book) {
        return res.status(404).json({ message: '图书不存在' });
      }

      const result = await readingStatusModel.updateProgress(userId, bookId, progress);

      res.json({
        message: '阅读进度更新成功',
        data: result
      });
    } catch (error) {
      console.error('更新阅读进度错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getReadingList(req, res) {
    try {
      const userId = req.user.id;
      const { status } = req.query;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;

      if (status && !VALID_STATUSES.includes(status)) {
        return res.status(400).json({ 
          message: '无效的状态值',
          validStatuses: VALID_STATUSES
        });
      }

      const books = await readingStatusModel.getUserReadingList(
        userId, 
        status, 
        { page, limit }
      );
      
      const total = await readingStatusModel.getUserReadingCount(userId, status);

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
      console.error('获取阅读列表错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getReadingStats(req, res) {
    try {
      const userId = req.user.id;
      const stats = await readingStatusModel.getUserReadingStats(userId);
      res.json(stats);
    } catch (error) {
      console.error('获取阅读统计错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getBookReadingStats(req, res) {
    try {
      const { bookId } = req.params;

      const book = await bookModel.findById(bookId);
      if (!book) {
        return res.status(404).json({ message: '图书不存在' });
      }

      const stats = await readingStatusModel.getBookReadingStats(bookId);
      res.json(stats);
    } catch (error) {
      console.error('获取图书阅读统计错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = readingStatusController;
