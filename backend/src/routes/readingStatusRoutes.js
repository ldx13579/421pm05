const express = require('express');
const { body, query } = require('express-validator');
const readingStatusController = require('../controllers/readingStatusController');
const { authenticateUser } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateUser);

router.get('/', readingStatusController.getReadingList);
router.get('/stats', readingStatusController.getReadingStats);
router.get('/books/:bookId', readingStatusController.getStatus);
router.get('/books/:bookId/stats', readingStatusController.getBookReadingStats);

router.put('/books/:bookId', [
  body('status').isIn(['want_to_read', 'reading', 'read']).withMessage('无效的状态值'),
  body('progress').optional().isInt({ min: 0 }).withMessage('进度值必须是非负整数')
], readingStatusController.setStatus);

router.patch('/books/:bookId/progress', [
  body('progress').isInt({ min: 0 }).withMessage('进度值必须是非负整数')
], readingStatusController.updateProgress);

router.delete('/books/:bookId', readingStatusController.removeStatus);

module.exports = router;
