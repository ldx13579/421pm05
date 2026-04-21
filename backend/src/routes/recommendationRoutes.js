const express = require('express');
const recommendationController = require('../controllers/recommendationController');
const { authenticateUser, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// 用户推荐路由 - 需要认证
router.get('/', authenticateUser, recommendationController.getRecommendations);
router.post('/refresh', authenticateUser, recommendationController.refreshRecommendations);

// 管理员路由
router.get('/stats', authenticateAdmin, recommendationController.getStats);

module.exports = router;
