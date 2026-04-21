const express = require('express');
const { body } = require('express-validator');
const bookController = require('../controllers/bookController');
const { authenticateUser, authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// 公开路由
router.get('/', bookController.getBooks);
router.get('/popular', bookController.getPopularBooks);
router.get('/latest', bookController.getLatestBooks);
router.get('/:id', bookController.getBookById);

// 需要认证的用户路由 - 用户登录后获取图书信息会包含收藏状态
router.get('/', authenticateUser, bookController.getBooks);
router.get('/popular', authenticateUser, bookController.getPopularBooks);
router.get('/latest', authenticateUser, bookController.getLatestBooks);
router.get('/:id', authenticateUser, bookController.getBookById);

// 管理员路由
router.post('/', authenticateAdmin, [
  body('title').notEmpty().withMessage('书名不能为空'),
  body('author').notEmpty().withMessage('作者不能为空')
], bookController.createBook);

router.put('/:id', authenticateAdmin, bookController.updateBook);
router.delete('/:id', authenticateAdmin, bookController.deleteBook);

module.exports = router;
