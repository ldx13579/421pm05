const express = require('express');
const recommendationController = require('../controllers/recommendationController');
const { authenticateUser, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateUser, recommendationController.getRecommendations);
router.post('/refresh', authenticateUser, recommendationController.refreshRecommendations);
router.get('/sources', authenticateUser, recommendationController.getRecommendationSources);

router.post('/impression', authenticateUser, recommendationController.recordImpression);
router.post('/feedback', authenticateUser, recommendationController.recordFeedback);
router.get('/my-history', authenticateUser, recommendationController.getMyHistory);

router.get('/stats', authenticateAdmin, recommendationController.getStats);
router.get('/stats/detailed', authenticateAdmin, recommendationController.getDetailedStats);
router.get('/stats/by-source', authenticateAdmin, recommendationController.getStatsBySource);
router.get('/stats/top-books', authenticateAdmin, recommendationController.getTopBooks);
router.get('/stats/daily-trends', authenticateAdmin, recommendationController.getDailyTrends);
router.get('/stats/performance/:recommendationId', authenticateAdmin, recommendationController.getRecommendationPerformance);

module.exports = router;
