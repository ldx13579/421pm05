const express = require('express');
const recommendationController = require('../controllers/recommendationController');
const { authenticateUser, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateUser, recommendationController.getRecommendations);
router.post('/refresh', authenticateUser, recommendationController.refreshRecommendations);
router.get('/sources', authenticateUser, recommendationController.getRecommendationSources);

router.get('/stats', authenticateAdmin, recommendationController.getStats);

module.exports = router;
