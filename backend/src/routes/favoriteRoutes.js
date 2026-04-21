const express = require('express');
const { body } = require('express-validator');
const favoriteController = require('../controllers/favoriteController');
const { authenticateUser } = require('../middleware/auth');

const router = express.Router();

// 所有收藏路由都需要用户认证
router.use(authenticateUser);

// 获取用户收藏列表
router.get('/', favoriteController.getUserFavorites);

// 检查是否已收藏某本图书
router.get('/check/:bookId', favoriteController.checkFavorite);

// 添加收藏
router.post('/', [
  body('bookId').isInt().withMessage('图书ID必须是整数')
], favoriteController.addFavorite);

// 移除收藏
router.delete('/:bookId', favoriteController.removeFavorite);

// 公开路由 - 获取图书被收藏次数
router.get('/count/:bookId', favoriteController.getBookFavoritesCount);

module.exports = router;
