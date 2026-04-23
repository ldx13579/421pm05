const express = require('express');
const { body } = require('express-validator');
const bookController = require('../controllers/bookController');
const { authenticateUser, authenticateAdmin, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, bookController.getBooks);
router.get('/popular', optionalAuth, bookController.getPopularBooks);
router.get('/latest', optionalAuth, bookController.getLatestBooks);
router.get('/ranking', optionalAuth, bookController.getHotRanking);
router.get('/:id', optionalAuth, bookController.getBookById);

router.post('/', authenticateAdmin, [
  body('title').notEmpty().withMessage('书名不能为空'),
  body('author').notEmpty().withMessage('作者不能为空')
], bookController.createBook);

router.put('/:id', authenticateAdmin, bookController.updateBook);
router.delete('/:id', authenticateAdmin, bookController.deleteBook);

module.exports = router;
