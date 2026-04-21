const favoriteModel = require('../models/favoriteModel');
const bookModel = require('../models/bookModel');

const favoriteController = {
  // 添加收藏
  async addFavorite(req, res) {
    try {
      const { bookId } = req.body;
      const userId = req.user.id;

      // 验证图书是否存在
      const book = await bookModel.findById(bookId);
      if (!book) {
        return res.status(404).json({ message: '图书不存在' });
      }

      // 检查是否已收藏
      const isFavorited = await favoriteModel.isFavorited(userId, bookId);
      if (isFavorited) {
        return res.status(400).json({ message: '已收藏该图书' });
      }

      await favoriteModel.add(userId, bookId);
      res.json({ message: '收藏成功' });
    } catch (error) {
      console.error('添加收藏错误:', error);
      if (error.message === '已收藏该图书') {
        return res.status(400).json({ message: error.message });
      }
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 移除收藏
  async removeFavorite(req, res) {
    try {
      const { bookId } = req.params;
      const userId = req.user.id;

      const success = await favoriteModel.remove(userId, bookId);
      if (!success) {
        return res.status(404).json({ message: '收藏记录不存在' });
      }

      res.json({ message: '已取消收藏' });
    } catch (error) {
      console.error('移除收藏错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 检查是否已收藏
  async checkFavorite(req, res) {
    try {
      const { bookId } = req.params;
      const userId = req.user.id;

      const isFavorited = await favoriteModel.isFavorited(userId, bookId);
      res.json({ isFavorited });
    } catch (error) {
      console.error('检查收藏状态错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取用户的收藏列表
  async getUserFavorites(req, res) {
    try {
      const userId = req.user.id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const offset = (page - 1) * limit;

      const favorites = await favoriteModel.getUserFavorites(userId, limit, offset);
      const total = await favoriteModel.getUserFavoritesCount(userId);

      res.json({
        favorites,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('获取收藏列表错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取图书被收藏次数
  async getBookFavoritesCount(req, res) {
    try {
      const { bookId } = req.params;
      const count = await favoriteModel.getBookFavoritesCount(bookId);
      res.json({ bookId, count });
    } catch (error) {
      console.error('获取图书收藏次数错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = favoriteController;
