const recommendationModel = require('../models/recommendationModel');
const bookModel = require('../models/bookModel');
const favoriteModel = require('../models/favoriteModel');

const recommendationController = {
  async getRecommendations(req, res) {
    try {
      const userId = req.user.id;
      const limit = parseInt(req.query.limit) || 10;

      let recommendations = await recommendationModel.getUserRecommendations(userId, limit);

      if (recommendations.length === 0) {
        recommendations = await recommendationModel.generateAndSaveRecommendations(userId, limit);
      }

      if (recommendations.length === 0) {
        const popularBooks = await bookModel.getPopular(limit);
        recommendations = popularBooks.map(book => ({
          ...book,
          bookId: book.id,
          book_id: book.id,
          score: book.average_rating || 0,
          reason: '热门推荐'
        }));
      }

      for (const rec of recommendations) {
        const bookId = rec.book_id || rec.bookId;
        rec.isFavorited = await favoriteModel.isFavorited(userId, bookId);
      }

      res.json(recommendations);
    } catch (error) {
      console.error('获取推荐错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async refreshRecommendations(req, res) {
    try {
      const userId = req.user.id;
      const limit = parseInt(req.query.limit) || 10;

      const recommendations = await recommendationModel.generateAndSaveRecommendations(userId, limit);

      for (const rec of recommendations) {
        const bookId = rec.book_id || rec.bookId;
        rec.isFavorited = await favoriteModel.isFavorited(userId, bookId);
      }

      res.json({
        message: '推荐已更新',
        recommendations
      });
    } catch (error) {
      console.error('刷新推荐错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getRecommendationSources(req, res) {
    try {
      const userId = req.user.id;
      const limit = parseInt(req.query.limit) || 10;

      const collaborative = await recommendationModel.generateCollaborativeRecommendations(userId, limit);
      const categoryBased = await recommendationModel.generateCategoryBasedRecommendations(userId, limit);
      const favoriteBased = await recommendationModel.generateFavoriteBasedRecommendations(userId, limit);
      const tagBased = await recommendationModel.generateTagBasedRecommendations(userId, limit);

      const results = {
        collaborative,
        categoryBased,
        favoriteBased,
        tagBased
      };

      for (const key of Object.keys(results)) {
        for (const rec of results[key]) {
          const bookId = rec.book_id || rec.bookId;
          rec.isFavorited = await favoriteModel.isFavorited(userId, bookId);
        }
      }

      res.json(results);
    } catch (error) {
      console.error('获取推荐来源错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getStats(req, res) {
    try {
      const stats = await recommendationModel.getStats();
      res.json(stats);
    } catch (error) {
      console.error('获取推荐统计错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = recommendationController;
