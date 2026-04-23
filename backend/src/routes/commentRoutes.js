const express = require('express');
const { body } = require('express-validator');
const commentController = require('../controllers/commentController');
const { authenticateUser, authenticateAdmin, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/book/:bookId', optionalAuth, commentController.getBookComments);
router.get('/:commentId/replies', optionalAuth, commentController.getCommentReplies);
router.get('/liked', authenticateUser, commentController.getLikedComments);
router.get('/:id', optionalAuth, commentController.getCommentById);

router.post('/', authenticateUser, [
  body('bookId').isInt().withMessage('图书ID必须是整数'),
  body('content').notEmpty().withMessage('评论内容不能为空'),
  body('parentId').optional().isInt().withMessage('父评论ID必须是整数')
], commentController.createComment);

router.get('/user', authenticateUser, commentController.getUserComments);
router.put('/:id', authenticateUser, commentController.updateComment);
router.delete('/:id', authenticateUser, commentController.deleteComment);

router.post('/:commentId/like', authenticateUser, commentController.likeComment);
router.delete('/:commentId/like', authenticateUser, commentController.unlikeComment);
router.get('/:commentId/like-status', authenticateUser, commentController.getCommentLikeStatus);

router.get('/', authenticateAdmin, commentController.getAllComments);
router.put('/:id/visibility', authenticateAdmin, [
  body('isVisible').isBoolean().withMessage('isVisible必须是布尔值')
], commentController.toggleCommentVisibility);
router.delete('/:id/admin', authenticateAdmin, commentController.deleteComment);

module.exports = router;
