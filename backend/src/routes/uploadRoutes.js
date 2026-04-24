const express = require('express');
const uploadController = require('../controllers/uploadController');
const uploadMiddleware = require('../middleware/upload');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/single', authenticateAdmin, uploadMiddleware.single('image'), uploadController.uploadImage);

router.post('/multiple', authenticateAdmin, uploadMiddleware.multiple('images', 5), uploadController.uploadMultipleImages);

router.post('/book-cover', authenticateAdmin, uploadMiddleware.single('cover'), uploadController.uploadBookCover);

router.delete('/:filename', authenticateAdmin, uploadController.deleteImage);

module.exports = router;
