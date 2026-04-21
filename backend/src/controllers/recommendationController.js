const recommendationModel = require('../models/recommendationModel');
const bookModel = require('../models/bookModel');
const favoriteModel = require('../models/favoriteModel');

const recommendationController = {
  // 获取用户的推荐图书
  async getRecommendations(req, res) {
    try {
      const userId = req.user.id;
      const limit = parseInt(req.query.limit) || 10;

      // 首先尝试获取已保存的推荐
      let recommendations = await recommendationModel.getUserRecommendations(userId, limit);

      // 如果没有保存的推荐，实时生成
      if (recommendations.length === 0) {
        // 尝试基于协同过滤的推荐
        const collaborativeRecs = await recommendationModel.generateRecommendations(userId, limit);
        
        // 尝试基于分类的推荐
        const categoryRecs = await recommendationModel.generateCategoryBasedRecommendations(userId, limit);

        // 合并并去重
        const seenBookIds = new Set();
        const mergedRecs = [];

        // 优先使用协同过滤的推荐
        for (const rec of collaborativeRecs) {
          if (!seenBookIds.has(rec.bookId)) {
            seenBookIds.add(rec.bookId);
            mergedRecs.push(rec);
          }
        }

        // 补充基于分类的推荐
        for (const rec of categoryRecs) {
          if (!seenBookIds.has(rec.bookId)) {
            seenBookIds.add(rec.bookId);
            mergedRecs.push(rec);
          }
        }

        // 如果还是没有推荐，返回热门图书
        if (mergedRecs.length === 0) {
          const popularBooks = await bookModel.getPopular(limit);
          recommendations = popularBooks.map(book => ({
            ...book,
            bookId: book.id,
            score: book.average_rating || 0,
            reason: '热门推荐'
          }));
        } else {
          recommendations = mergedRecs.slice(0, limit);
          
          // 保存推荐到数据库
          if (recommendations.length > 0) {
            await recommendationModel.batchCreate(userId, recommendations);
          }
        }
      }

      // 如果用户已登录，检查每本书是否已被收藏
      for (const rec of recommendations) {
        rec.isFavorited = await favoriteModel.isFavorited(userId, rec.book_id || rec.bookId);
      }

      res.json(recommendations);
    } catch (error) {
      console.error('获取推荐错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 重新生成推荐
  async refreshRecommendations(req, res) {
    try {
      const userId = req.user.id;
      const limit = parseInt(req.query.limit) || 10;

      // 基于协同过滤的推荐
      const collaborativeRecs = await recommendationModel.generateRecommendations(userId, limit);
      
      // 基于分类的推荐
      const categoryRecs = await recommendationModel.generateCategoryBasedRecommendations(userId, limit);

      // 合并并去重
      const seenBookIds = new Set();
      const mergedRecs = [];

      for (const rec of collaborativeRecs) {
        if (!seenBookIds.has(rec.bookId)) {
          seenBookIds.add(rec.bookId);
          mergedRecs.push(rec);
        }
      }

      for (const rec of categoryRecs) {
        if (!seenBookIds.has(rec.bookId)) {
          seenBookIds.add(rec.bookId);
          mergedRecs.push(rec);
        }
      }

      // 保存到数据库
      if (mergedRecs.length > 0) {
        await recommendationModel.batchCreate(userId, mergedRecs);
      }

      // 获取更新后的推荐
      const recommendations = await recommendationModel.getUserRecommendations(userId, limit);

      // 检查收藏状态
      for (const rec of recommendations) {
        rec.isFavorited = await favoriteModel.isFavorited(userId, rec.book_id);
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

  // 管理员获取推荐统计数据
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
