const express = require('express');
const { body } = require('express-validator');
const commentController = require('../controllers/commentController');
const { authenticateUser, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// 公开路由 - 获取图书的评论列表
router.get('/book/:bookId', commentController.getBookComments);

// 需要用户认证的路由
router.post('/', authenticateUser, [
  body('bookId').isInt().withMessage('图书ID必须是整数'),
  body('content').notEmpty().withMessage('评论内容不能为空')
], commentController.createComment);

router.get('/user', authenticateUser, commentController.getUserComments);
router.put('/:id', authenticateUser, commentController.updateComment);
router.delete('/:id', authenticateUser, commentController.deleteComment);

// 管理员路由
router.get('/', authenticateAdmin, commentController.getAllComments);
router.get('/:id', authenticateAdmin, commentController.getCommentById);
router.put('/:id/visibility', authenticateAdmin, [
  body('isVisible').isBoolean().withMessage('isVisible必须是布尔值')
], commentController.toggleCommentVisibility);
router.delete('/:id/admin', authenticateAdmin, commentController.deleteComment);

module.exports = router;
