const express = require('express');
const { body } = require('express-validator');
const ratingController = require('../controllers/ratingController');
const { authenticateUser } = require('../middleware/auth');

const router = express.Router();

// 公开路由 - 获取图书的评分列表
router.get('/book/:bookId', ratingController.getBookRatings);

// 需要用户认证的路由
router.use(authenticateUser);

// 获取用户对某本图书的评分
router.get('/book/:bookId/user', ratingController.getUserRating);

// 获取用户的所有评分
router.get('/user', ratingController.getUserRatings);

// 添加或更新评分
router.post('/', [
  body('bookId').isInt().withMessage('图书ID必须是整数'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('评分必须在1-5之间')
], ratingController.upsertRating);

// 删除评分
router.delete('/:bookId', ratingController.deleteRating);

module.exports = router;
