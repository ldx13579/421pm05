const express = require('express');
const { body } = require('express-validator');
const tagController = require('../controllers/tagController');
const { authenticateAdmin, authenticateUser } = require('../middleware/auth');

const router = express.Router();

router.get('/', tagController.getTags);
router.get('/popular', tagController.getPopularTags);
router.get('/:tagId/books', tagController.getBooksByTag);

router.post('/', authenticateAdmin, [
  body('name').notEmpty().withMessage('标签名不能为空').isLength({ max: 50 }).withMessage('标签名不能超过50个字符'),
  body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('颜色格式不正确')
], tagController.createTag);

router.put('/:id', authenticateAdmin, [
  body('name').optional().notEmpty().withMessage('标签名不能为空').isLength({ max: 50 }).withMessage('标签名不能超过50个字符'),
  body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('颜色格式不正确')
], tagController.updateTag);

router.delete('/:id', authenticateAdmin, tagController.deleteTag);

router.get('/books/:bookId', tagController.getBookTags);
router.put('/books/:bookId', authenticateAdmin, tagController.updateBookTags);
router.post('/books/:bookId/tags/:tagId', authenticateAdmin, tagController.addTagToBook);
router.delete('/books/:bookId/tags/:tagId', authenticateAdmin, tagController.removeTagFromBook);

module.exports = router;
