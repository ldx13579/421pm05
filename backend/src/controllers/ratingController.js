const ratingModel = require('../models/ratingModel');
const bookModel = require('../models/bookModel');
const { validationResult } = require('express-validator');

const ratingController = {
  // 添加或更新评分
  async upsertRating(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          message: '数据验证失败', 
          errors: errors.array() 
        });
      }

      const { bookId, rating } = req.body;
      const userId = req.user.id;

      // 验证图书是否存在
      const book = await bookModel.findById(bookId);
      if (!book) {
        return res.status(404).json({ message: '图书不存在' });
      }

      // 验证评分范围
      if (rating < 1 || rating > 5) {
        return res.status(400).json({ message: '评分必须在1-5之间' });
      }

      await ratingModel.upsert(userId, bookId, rating);
      
      // 更新图书评分统计
      await bookModel.updateRatingStats(bookId);

      // 获取更新后的评分
      const newRating = await ratingModel.getUserRating(userId, bookId);
      
      res.json({
        message: '评分成功',
        rating: newRating
      });
    } catch (error) {
      console.error('评分错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取用户对图书的评分
  async getUserRating(req, res) {
    try {
      const { bookId } = req.params;
      const userId = req.user.id;

      const rating = await ratingModel.getUserRating(userId, bookId);
      res.json(rating || null);
    } catch (error) {
      console.error('获取用户评分错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取图书的评分列表
  async getBookRatings(req, res) {
    try {
      const { bookId } = req.params;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const offset = (page - 1) * limit;

      const ratings = await ratingModel.getBookRatings(bookId, limit, offset);
      const stats = await ratingModel.getBookRatingStats(bookId);

      res.json({
        ratings,
        stats: {
          averageRating: stats.average_rating ? parseFloat(stats.average_rating) : 0,
          totalRatings: stats.total_ratings,
          distribution: {
            1: stats.count_1 || 0,
            2: stats.count_2 || 0,
            3: stats.count_3 || 0,
            4: stats.count_4 || 0,
            5: stats.count_5 || 0
          }
        }
      });
    } catch (error) {
      console.error('获取图书评分错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 删除评分
  async deleteRating(req, res) {
    try {
      const { bookId } = req.params;
      const userId = req.user.id;

      const success = await ratingModel.delete(userId, bookId);
      if (!success) {
        return res.status(404).json({ message: '评分记录不存在' });
      }

      // 更新图书评分统计
      await bookModel.updateRatingStats(bookId);

      res.json({ message: '评分已删除' });
    } catch (error) {
      console.error('删除评分错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取用户的所有评分
  async getUserRatings(req, res) {
    try {
      const userId = req.user.id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const offset = (page - 1) * limit;

      const ratings = await ratingModel.getUserRatings(userId, limit, offset);
      res.json(ratings);
    } catch (error) {
      console.error('获取用户评分列表错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = ratingController;
