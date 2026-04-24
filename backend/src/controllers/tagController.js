const tagModel = require('../models/tagModel');
const bookModel = require('../models/bookModel');

const tagController = {
  async getTags(req, res) {
    try {
      const tags = await tagModel.findAll();
      res.json(tags);
    } catch (error) {
      console.error('获取标签列表错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getPopularTags(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 10;
      const tags = await tagModel.getPopularTags(limit);
      res.json(tags);
    } catch (error) {
      console.error('获取热门标签错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async createTag(req, res) {
    try {
      const { name, color } = req.body;
      
      if (!name || name.trim() === '') {
        return res.status(400).json({ message: '标签名不能为空' });
      }

      if (name.trim().length > 50) {
        return res.status(400).json({ message: '标签名不能超过50个字符' });
      }

      const tagId = await tagModel.create(name, color || '#3b82f6');
      const tag = await tagModel.findById(tagId);
      
      res.status(201).json({
        message: '标签创建成功',
        tag
      });
    } catch (error) {
      console.error('创建标签错误:', error);
      if (error.message === '标签名已存在') {
        return res.status(400).json({ message: '标签名已存在' });
      }
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async updateTag(req, res) {
    try {
      const { id } = req.params;
      const { name, color } = req.body;
      
      const existingTag = await tagModel.findById(id);
      if (!existingTag) {
        return res.status(404).json({ message: '标签不存在' });
      }

      if (name && name.trim() === '') {
        return res.status(400).json({ message: '标签名不能为空' });
      }

      const newName = name !== undefined ? name : existingTag.name;
      const newColor = color !== undefined ? color : existingTag.color;

      const success = await tagModel.update(id, newName, newColor);
      if (!success) {
        return res.status(400).json({ message: '更新失败' });
      }

      const tag = await tagModel.findById(id);
      res.json({
        message: '标签更新成功',
        tag
      });
    } catch (error) {
      console.error('更新标签错误:', error);
      if (error.message === '标签名已存在') {
        return res.status(400).json({ message: '标签名已存在' });
      }
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async deleteTag(req, res) {
    try {
      const { id } = req.params;
      
      const existingTag = await tagModel.findById(id);
      if (!existingTag) {
        return res.status(404).json({ message: '标签不存在' });
      }

      const success = await tagModel.delete(id);
      if (!success) {
        return res.status(400).json({ message: '删除失败' });
      }

      res.json({ message: '标签已删除' });
    } catch (error) {
      console.error('删除标签错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getBookTags(req, res) {
    try {
      const { bookId } = req.params;
      
      const book = await bookModel.findById(bookId);
      if (!book) {
        return res.status(404).json({ message: '图书不存在' });
      }

      const tags = await tagModel.getBookTags(bookId);
      res.json(tags);
    } catch (error) {
      console.error('获取图书标签错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async updateBookTags(req, res) {
    try {
      const { bookId } = req.params;
      const { tagIds } = req.body;
      
      const book = await bookModel.findById(bookId);
      if (!book) {
        return res.status(404).json({ message: '图书不存在' });
      }

      if (!Array.isArray(tagIds)) {
        return res.status(400).json({ message: 'tagIds 必须是数组' });
      }

      await tagModel.updateBookTags(bookId, tagIds);
      
      const updatedTags = await tagModel.getBookTags(bookId);
      res.json({
        message: '标签更新成功',
        tags: updatedTags
      });
    } catch (error) {
      console.error('更新图书标签错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async addTagToBook(req, res) {
    try {
      const { bookId, tagId } = req.params;
      
      const book = await bookModel.findById(bookId);
      if (!book) {
        return res.status(404).json({ message: '图书不存在' });
      }

      const tag = await tagModel.findById(tagId);
      if (!tag) {
        return res.status(404).json({ message: '标签不存在' });
      }

      const success = await tagModel.addTagToBook(bookId, tagId);
      if (!success) {
        return res.status(400).json({ message: '该图书已有此标签' });
      }

      const tags = await tagModel.getBookTags(bookId);
      res.json({
        message: '标签添加成功',
        tags
      });
    } catch (error) {
      console.error('添加标签到图书错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async removeTagFromBook(req, res) {
    try {
      const { bookId, tagId } = req.params;
      
      const success = await tagModel.removeTagFromBook(bookId, tagId);
      if (!success) {
        return res.status(404).json({ message: '标签不存在' });
      }

      const tags = await tagModel.getBookTags(bookId);
      res.json({
        message: '标签已移除',
        tags
      });
    } catch (error) {
      console.error('移除图书标签错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getBooksByTag(req, res) {
    try {
      const { tagId } = req.params;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      const tag = await tagModel.findById(tagId);
      if (!tag) {
        return res.status(404).json({ message: '标签不存在' });
      }

      const books = await tagModel.getBooksByTag(tagId, { page, limit });
      const total = await tagModel.getBooksByTagCount(tagId);

      res.json({
        tag,
        books,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('获取标签下图书错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = tagController;
