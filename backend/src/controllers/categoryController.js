const categoryModel = require('../models/categoryModel');
const { validationResult } = require('express-validator');

const categoryController = {
  // 获取所有分类
  async getCategories(req, res) {
    try {
      const categories = await categoryModel.findAll();
      res.json(categories);
    } catch (error) {
      console.error('获取分类列表错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取单个分类
  async getCategoryById(req, res) {
    try {
      const { id } = req.params;
      const category = await categoryModel.findById(id);

      if (!category) {
        return res.status(404).json({ message: '分类不存在' });
      }

      // 获取该分类下的图书数量
      const bookCount = await categoryModel.getBookCount(id);
      category.bookCount = bookCount;

      res.json(category);
    } catch (error) {
      console.error('获取分类详情错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员创建分类
  async createCategory(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          message: '数据验证失败', 
          errors: errors.array() 
        });
      }

      const { name, description } = req.body;

      try {
        const categoryId = await categoryModel.create(name, description);
        const category = await categoryModel.findById(categoryId);

        res.status(201).json({
          message: '分类创建成功',
          category
        });
      } catch (error) {
        if (error.message === '分类名称已存在') {
          return res.status(400).json({ message: '分类名称已存在' });
        }
        throw error;
      }
    } catch (error) {
      console.error('创建分类错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员更新分类
  async updateCategory(req, res) {
    try {
      const { id } = req.params;
      const { name, description } = req.body;

      // 验证分类是否存在
      const existingCategory = await categoryModel.findById(id);
      if (!existingCategory) {
        return res.status(404).json({ message: '分类不存在' });
      }

      const updates = {};
      if (name) updates.name = name;
      if (description !== undefined) updates.description = description;

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: '没有提供更新数据' });
      }

      try {
        const success = await categoryModel.update(id, updates);
        if (!success) {
          return res.status(400).json({ message: '更新失败' });
        }

        const category = await categoryModel.findById(id);
        res.json({
          message: '分类更新成功',
          category
        });
      } catch (error) {
        if (error.message === '分类名称已存在') {
          return res.status(400).json({ message: '分类名称已存在' });
        }
        throw error;
      }
    } catch (error) {
      console.error('更新分类错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员删除分类
  async deleteCategory(req, res) {
    try {
      const { id } = req.params;

      // 验证分类是否存在
      const existingCategory = await categoryModel.findById(id);
      if (!existingCategory) {
        return res.status(404).json({ message: '分类不存在' });
      }

      // 检查分类下是否有图书
      const bookCount = await categoryModel.getBookCount(id);
      if (bookCount > 0) {
        return res.status(400).json({ 
          message: '该分类下仍有图书，无法删除',
          bookCount
        });
      }

      const success = await categoryModel.delete(id);
      if (!success) {
        return res.status(400).json({ message: '删除失败' });
      }

      res.json({ message: '分类已删除' });
    } catch (error) {
      console.error('删除分类错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = categoryController;
