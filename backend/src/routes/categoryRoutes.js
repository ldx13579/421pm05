const express = require('express');
const { body } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

// 公开路由
router.get('/', categoryController.getCategories);
router.get('/:id', categoryController.getCategoryById);

// 管理员路由
router.post('/', authenticateAdmin, [
  body('name').notEmpty().withMessage('分类名称不能为空')
], categoryController.createCategory);

router.put('/:id', authenticateAdmin, categoryController.updateCategory);
router.delete('/:id', authenticateAdmin, categoryController.deleteCategory);

module.exports = router;
