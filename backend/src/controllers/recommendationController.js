const recommendationModel = require('../models/recommendationModel');
const recommendationFeedbackModel = require('../models/recommendationFeedbackModel');
const bookModel = require('../models/bookModel');
const favoriteModel = require('../models/favoriteModel');

const getClientInfo = (req) => ({
  ipAddress: req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for'],
  userAgent: req.headers['user-agent'],
  sessionId: req.sessionID || null
});

const recommendationController = {
  async getRecommendations(req, res) {
    try {
      const userId = req.user.id;
      const limit = parseInt(req.query.limit) || 10;
      const page = req.query.page || 'home';
      const autoRecord = req.query.record !== 'false';

      let recommendations = await recommendationModel.getUserRecommendations(userId, limit);

      if (recommendations.length === 0) {
        recommendations = await recommendationModel.generateAndSaveRecommendations(userId, limit);
      }

      if (recommendations.length === 0) {
        const popularBooks = await bookModel.getPopular(limit);
        recommendations = popularBooks.map((book, index) => ({
          id: null,
          user_id: userId,
          book_id: book.id,
          bookId: book.id,
          score: book.average_rating || 0,
          reason: '热门推荐',
          source: 'popular',
          position: index,
          ...book
        }));
      }

      for (const rec of recommendations) {
        const bookId = rec.book_id || rec.bookId;
        rec.isFavorited = await favoriteModel.isFavorited(userId, bookId);
      }

      if (autoRecord && recommendations.length > 0) {
        try {
          const clientInfo = getClientInfo(req);
          const impressions = recommendations.map((rec, index) => ({
            recommendationId: rec.id || null,
            bookId: rec.book_id || rec.bookId,
            position: rec.position !== undefined ? rec.position : index,
            source: rec.source || 'popular'
          }));
          await recommendationFeedbackModel.batchRecordImpressions(
            userId, impressions, page, clientInfo.sessionId, clientInfo.ipAddress, clientInfo.userAgent
          );
        } catch (recordError) {
          console.error('记录推荐展示失败:', recordError);
        }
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

  async recordImpression(req, res) {
    try {
      const userId = req.user.id;
      const { bookId, recommendationId, position, source, page } = req.body;

      if (!bookId) {
        return res.status(400).json({ message: '缺少 bookId 参数' });
      }

      const clientInfo = getClientInfo(req);
      const impressionId = await recommendationFeedbackModel.recordImpression({
        userId,
        bookId,
        recommendationId,
        position,
        source,
        page: page || 'home',
        ...clientInfo
      });

      res.json({
        message: '记录成功',
        impressionId
      });
    } catch (error) {
      console.error('记录展示错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async recordFeedback(req, res) {
    try {
      const userId = req.user.id;
      const {
        bookId,
        recommendationId,
        impressionId,
        actionType,
        actionValue,
        ratingValue,
        readingStatus,
        page,
        responseTimeMs
      } = req.body;

      if (!bookId || !actionType) {
        return res.status(400).json({ message: '缺少必要参数: bookId 或 actionType' });
      }

      const validActions = ['view', 'click', 'favorite', 'unfavorite', 'rating', 'add_to_reading', 'change_status', 'comment', 'share'];
      if (!validActions.includes(actionType)) {
        return res.status(400).json({ message: `无效的 actionType，可选值: ${validActions.join(', ')}` });
      }

      const clientInfo = getClientInfo(req);
      const feedbackId = await recommendationFeedbackModel.recordFeedback({
        userId,
        bookId,
        recommendationId,
        impressionId,
        actionType,
        actionValue,
        ratingValue,
        readingStatus,
        page,
        responseTimeMs,
        ...clientInfo
      });

      res.json({
        message: '反馈记录成功',
        feedbackId
      });
    } catch (error) {
      console.error('记录反馈错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getMyHistory(req, res) {
    try {
      const userId = req.user.id;
      const limit = parseInt(req.query.limit) || 50;

      const impressions = await recommendationFeedbackModel.getUserImpressions(userId, limit);
      const feedbacks = await recommendationFeedbackModel.getUserFeedbacks(userId, limit);

      res.json({
        impressions,
        feedbacks
      });
    } catch (error) {
      console.error('获取历史记录错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getStats(req, res) {
    try {
      const periodDays = req.query.periodDays ? parseInt(req.query.periodDays) : null;
      const basic = await recommendationFeedbackModel.getBasicStats(periodDays);
      const oldStats = await recommendationModel.getStats();

      res.json({
        ...oldStats,
        feedbackStats: basic
      });
    } catch (error) {
      console.error('获取推荐统计错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getDetailedStats(req, res) {
    try {
      const periodDays = req.query.periodDays ? parseInt(req.query.periodDays) : 30;
      const stats = await recommendationFeedbackModel.getDetailedStats(periodDays);

      res.json(stats);
    } catch (error) {
      console.error('获取详细统计错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getStatsBySource(req, res) {
    try {
      const periodDays = req.query.periodDays ? parseInt(req.query.periodDays) : null;
      const stats = await recommendationFeedbackModel.getStatsBySource(periodDays);

      res.json(stats);
    } catch (error) {
      console.error('按来源统计错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getTopBooks(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 20;
      const periodDays = req.query.periodDays ? parseInt(req.query.periodDays) : null;
      const books = await recommendationFeedbackModel.getTopRecommendedBooks(limit, periodDays);

      res.json(books);
    } catch (error) {
      console.error('获取热门推荐图书错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getDailyTrends(req, res) {
    try {
      const days = parseInt(req.query.days) || 7;
      const trends = await recommendationFeedbackModel.getDailyTrends(days);

      res.json(trends);
    } catch (error) {
      console.error('获取日趋势错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getRecommendationPerformance(req, res) {
    try {
      const { recommendationId } = req.params;

      if (!recommendationId) {
        return res.status(400).json({ message: '缺少 recommendationId' });
      }

      const performance = await recommendationFeedbackModel.getRecommendationPerformance(parseInt(recommendationId));

      if (!performance) {
        return res.status(404).json({ message: '推荐记录不存在' });
      }

      res.json(performance);
    } catch (error) {
      console.error('获取推荐效果错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = recommendationController;
