const pool = require('../config/database');

const POSITIVE_ACTIONS = ['click', 'favorite', 'rating', 'add_to_reading', 'change_status', 'comment', 'share'];
const NEGATIVE_ACTIONS = ['unfavorite'];

const recommendationFeedbackModel = {
  async recordImpression(data) {
    const {
      userId,
      recommendationId = null,
      bookId,
      position = null,
      source = null,
      page = 'home',
      sessionId = null,
      ipAddress = null,
      userAgent = null
    } = data;

    const [result] = await pool.query(
      `INSERT INTO recommendation_impressions 
       (user_id, recommendation_id, book_id, position, source, page, session_id, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, recommendationId, bookId, position, source, page, sessionId, ipAddress, userAgent]
    );

    if (recommendationId) {
      await pool.query(
        `UPDATE recommendations SET is_displayed = TRUE, displayed_at = NOW() WHERE id = ?`,
        [recommendationId]
      );
    }

    return result.insertId;
  },

  async batchRecordImpressions(userId, impressions, page = 'home', sessionId = null, ipAddress = null, userAgent = null) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const impressionIds = [];
      for (const impression of impressions) {
        const [result] = await connection.query(
          `INSERT INTO recommendation_impressions 
           (user_id, recommendation_id, book_id, position, source, page, session_id, ip_address, user_agent)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [userId, impression.recommendationId, impression.bookId, impression.position, impression.source, page, sessionId, ipAddress, userAgent]
        );
        impressionIds.push(result.insertId);

        if (impression.recommendationId) {
          await connection.query(
            `UPDATE recommendations SET is_displayed = TRUE, displayed_at = NOW() WHERE id = ?`,
            [impression.recommendationId]
          );
        }
      }

      await connection.commit();
      return impressionIds;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async recordFeedback(data) {
    const {
      userId,
      recommendationId = null,
      bookId,
      impressionId = null,
      actionType,
      actionValue = null,
      ratingValue = null,
      readingStatus = null,
      page = null,
      sessionId = null,
      ipAddress = null,
      userAgent = null,
      responseTimeMs = null
    } = data;

    const isPositive = POSITIVE_ACTIONS.includes(actionType) ? true :
                       NEGATIVE_ACTIONS.includes(actionType) ? false : null;

    const [result] = await pool.query(
      `INSERT INTO recommendation_feedbacks 
       (user_id, recommendation_id, book_id, impression_id, action_type, action_value, 
        rating_value, reading_status, page, session_id, ip_address, user_agent, response_time_ms, is_positive)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, recommendationId, bookId, impressionId, actionType, actionValue,
       ratingValue, readingStatus, page, sessionId, ipAddress, userAgent, responseTimeMs, isPositive]
    );

    return result.insertId;
  },

  async getUserImpressions(userId, limit = 100) {
    const [impressions] = await pool.query(
      `SELECT i.*, b.title, b.author, b.cover_image, r.score as recommendation_score, r.reason
       FROM recommendation_impressions i
       JOIN books b ON i.book_id = b.id
       LEFT JOIN recommendations r ON i.recommendation_id = r.id
       WHERE i.user_id = ?
       ORDER BY i.created_at DESC
       LIMIT ?`,
      [userId, limit]
    );
    return impressions;
  },

  async getUserFeedbacks(userId, limit = 100) {
    const [feedbacks] = await pool.query(
      `SELECT f.*, b.title, b.author, b.cover_image
       FROM recommendation_feedbacks f
       JOIN books b ON f.book_id = b.id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC
       LIMIT ?`,
      [userId, limit]
    );
    return feedbacks;
  },

  async getBasicStats(periodDays = null) {
    let dateCondition = '';
    let params = [];

    if (periodDays) {
      dateCondition = 'AND i.created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)';
      params = [periodDays];
    }

    const [impressionStats] = await pool.query(
      `SELECT 
        COUNT(DISTINCT i.user_id) as unique_users,
        COUNT(DISTINCT i.book_id) as unique_books,
        COUNT(*) as total_impressions
       FROM recommendation_impressions i
       WHERE 1=1 ${dateCondition}`,
      params
    );

    const [feedbackStats] = await pool.query(
      `SELECT 
        COUNT(*) as total_feedbacks,
        SUM(CASE WHEN is_positive = TRUE THEN 1 ELSE 0 END) as positive_feedbacks,
        SUM(CASE WHEN is_positive = FALSE THEN 1 ELSE 0 END) as negative_feedbacks,
        SUM(CASE WHEN action_type = 'click' THEN 1 ELSE 0 END) as clicks,
        SUM(CASE WHEN action_type = 'favorite' THEN 1 ELSE 0 END) as favorites,
        SUM(CASE WHEN action_type = 'rating' THEN 1 ELSE 0 END) as ratings,
        SUM(CASE WHEN action_type = 'add_to_reading' OR action_type = 'change_status' THEN 1 ELSE 0 END) as reading_actions
       FROM recommendation_feedbacks f
       WHERE 1=1 ${dateCondition}`,
      params
    );

    const totalImpressions = impressionStats[0].total_impressions || 0;
    const totalFeedbacks = feedbackStats[0].total_feedbacks || 0;
    const positiveFeedbacks = feedbackStats[0].positive_feedbacks || 0;
    const clicks = feedbackStats[0].clicks || 0;

    return {
      periodDays,
      uniqueUsers: impressionStats[0].unique_users || 0,
      uniqueBooks: impressionStats[0].unique_books || 0,
      totalImpressions,
      totalFeedbacks,
      positiveFeedbacks,
      negativeFeedbacks: feedbackStats[0].negative_feedbacks || 0,
      clicks,
      favorites: feedbackStats[0].favorites || 0,
      ratings: feedbackStats[0].ratings || 0,
      readingActions: feedbackStats[0].reading_actions || 0,
      clickThroughRate: totalImpressions > 0 ? Number((clicks / totalImpressions * 100).toFixed(2)) : 0,
      conversionRate: totalImpressions > 0 ? Number((positiveFeedbacks / totalImpressions * 100).toFixed(2)) : 0,
      positiveRate: totalFeedbacks > 0 ? Number((positiveFeedbacks / totalFeedbacks * 100).toFixed(2)) : 0
    };
  },

  async getStatsBySource(periodDays = null) {
    let dateCondition = '';
    let params = [];

    if (periodDays) {
      dateCondition = 'AND i.created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)';
      params = [periodDays];
    }

    const [stats] = await pool.query(
      `SELECT 
        i.source,
        COUNT(DISTINCT i.user_id) as unique_users,
        COUNT(*) as total_impressions,
        COUNT(DISTINCT f.id) as total_feedbacks,
        SUM(CASE WHEN f.is_positive = TRUE THEN 1 ELSE 0 END) as positive_feedbacks,
        SUM(CASE WHEN f.action_type = 'click' THEN 1 ELSE 0 END) as clicks,
        SUM(CASE WHEN f.action_type = 'favorite' THEN 1 ELSE 0 END) as favorites
       FROM recommendation_impressions i
       LEFT JOIN recommendation_feedbacks f ON i.id = f.impression_id
       WHERE i.source IS NOT NULL ${dateCondition}
       GROUP BY i.source
       ORDER BY total_impressions DESC`,
      params
    );

    return stats.map(s => ({
      source: s.source,
      uniqueUsers: s.unique_users || 0,
      totalImpressions: s.total_impressions || 0,
      totalFeedbacks: s.total_feedbacks || 0,
      positiveFeedbacks: s.positive_feedbacks || 0,
      clicks: s.clicks || 0,
      favorites: s.favorites || 0,
      clickThroughRate: s.total_impressions > 0 ? Number((s.clicks / s.total_impressions * 100).toFixed(2)) : 0,
      positiveRate: s.total_feedbacks > 0 ? Number((s.positive_feedbacks / s.total_feedbacks * 100).toFixed(2)) : 0
    }));
  },

  async getTopRecommendedBooks(limit = 20, periodDays = null) {
    let dateCondition = '';
    let params = [limit];

    if (periodDays) {
      dateCondition = 'AND i.created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)';
      params = [periodDays, limit];
    }

    const [books] = await pool.query(
      `SELECT 
        b.id,
        b.title,
        b.author,
        b.cover_image,
        b.average_rating,
        COUNT(DISTINCT i.user_id) as shown_users_count,
        COUNT(*) as total_impressions,
        COUNT(DISTINCT f.id) as total_feedbacks,
        SUM(CASE WHEN f.is_positive = TRUE THEN 1 ELSE 0 END) as positive_feedbacks,
        SUM(CASE WHEN f.action_type = 'click' THEN 1 ELSE 0 END) as clicks,
        SUM(CASE WHEN f.action_type = 'favorite' THEN 1 ELSE 0 END) as favorites
       FROM recommendation_impressions i
       JOIN books b ON i.book_id = b.id
       LEFT JOIN recommendation_feedbacks f ON i.id = f.impression_id
       WHERE 1=1 ${dateCondition}
       GROUP BY b.id, b.title, b.author, b.cover_image, b.average_rating
       ORDER BY total_impressions DESC
       LIMIT ?`,
      params
    );

    return books.map(b => ({
      ...b,
      clickThroughRate: b.total_impressions > 0 ? Number((b.clicks / b.total_impressions * 100).toFixed(2)) : 0,
      positiveRate: b.total_feedbacks > 0 ? Number((b.positive_feedbacks / b.total_feedbacks * 100).toFixed(2)) : 0
    }));
  },

  async getDailyTrends(days = 7) {
    const [trends] = await pool.query(
      `SELECT 
        DATE(created_at) as date,
        COUNT(*) as impressions,
        COUNT(DISTINCT user_id) as unique_users
       FROM recommendation_impressions
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY DATE(created_at)
       ORDER BY date DESC`,
      [days]
    );

    const [feedbackTrends] = await pool.query(
      `SELECT 
        DATE(created_at) as date,
        COUNT(*) as feedbacks,
        SUM(CASE WHEN is_positive = TRUE THEN 1 ELSE 0 END) as positive_feedbacks,
        SUM(CASE WHEN action_type = 'click' THEN 1 ELSE 0 END) as clicks
       FROM recommendation_feedbacks
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY DATE(created_at)
       ORDER BY date DESC`,
      [days]
    );

    const feedbackMap = {};
    for (const fb of feedbackTrends) {
      feedbackMap[fb.date] = fb;
    }

    return trends.map(t => {
      const fb = feedbackMap[t.date] || { feedbacks: 0, positive_feedbacks: 0, clicks: 0 };
      return {
        date: t.date,
        impressions: t.impressions,
        uniqueUsers: t.unique_users,
        feedbacks: fb.feedbacks,
        positiveFeedbacks: fb.positive_feedbacks,
        clicks: fb.clicks,
        clickThroughRate: t.impressions > 0 ? Number((fb.clicks / t.impressions * 100).toFixed(2)) : 0
      };
    });
  },

  async getRecommendationPerformance(recommendationId) {
    const [recommendation] = await pool.query(
      `SELECT r.*, b.title, b.author, b.cover_image
       FROM recommendations r
       JOIN books b ON r.book_id = b.id
       WHERE r.id = ?`,
      [recommendationId]
    );

    if (!recommendation || recommendation.length === 0) {
      return null;
    }

    const [stats] = await pool.query(
      `SELECT 
        COUNT(DISTINCT i.id) as total_impressions,
        COUNT(DISTINCT i.user_id) as unique_users_shown,
        COUNT(DISTINCT f.id) as total_feedbacks,
        SUM(CASE WHEN f.is_positive = TRUE THEN 1 ELSE 0 END) as positive_feedbacks,
        SUM(CASE WHEN f.action_type = 'click' THEN 1 ELSE 0 END) as clicks,
        SUM(CASE WHEN f.action_type = 'favorite' THEN 1 ELSE 0 END) as favorites,
        SUM(CASE WHEN f.action_type = 'rating' THEN 1 ELSE 0 END) as ratings
       FROM recommendation_impressions i
       LEFT JOIN recommendation_feedbacks f ON i.id = f.impression_id
       WHERE i.recommendation_id = ?`,
      [recommendationId]
    );

    const s = stats[0];

    return {
      ...recommendation[0],
      performance: {
        totalImpressions: s.total_impressions || 0,
        uniqueUsersShown: s.unique_users_shown || 0,
        totalFeedbacks: s.total_feedbacks || 0,
        positiveFeedbacks: s.positive_feedbacks || 0,
        clicks: s.clicks || 0,
        favorites: s.favorites || 0,
        ratings: s.ratings || 0,
        clickThroughRate: s.total_impressions > 0 ? Number((s.clicks / s.total_impressions * 100).toFixed(2)) : 0,
        positiveRate: s.total_feedbacks > 0 ? Number((s.positive_feedbacks / s.total_feedbacks * 100).toFixed(2)) : 0
      }
    };
  },

  async getDetailedStats(periodDays = 30) {
    return {
      basic: await this.getBasicStats(periodDays),
      bySource: await this.getStatsBySource(periodDays),
      topBooks: await this.getTopRecommendedBooks(10, periodDays),
      dailyTrends: await this.getDailyTrends(7)
    };
  }
};

module.exports = recommendationFeedbackModel;
