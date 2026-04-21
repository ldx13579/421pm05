const commentModel = require('../models/commentModel');
const bookModel = require('../models/bookModel');
const { validationResult } = require('express-validator');

const commentController = {
  // 创建评论
  async createComment(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          message: '数据验证失败', 
          errors: errors.array() 
        });
      }

      const { bookId, content } = req.body;
      const userId = req.user.id;

      // 验证图书是否存在
      const book = await bookModel.findById(bookId);
      if (!book) {
        return res.status(404).json({ message: '图书不存在' });
      }

      const commentId = await commentModel.create(userId, bookId, content);
      const comment = await commentModel.findById(commentId);

      res.status(201).json({
        message: '评论发表成功',
        comment
      });
    } catch (error) {
      console.error('创建评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取图书的评论列表
  async getBookComments(req, res) {
    try {
      const { bookId } = req.params;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      const options = {
        page,
        limit,
        includeHidden: req.user?.role === 'admin' // 管理员可以看到隐藏的评论
      };

      const comments = await commentModel.getBookComments(bookId, options);
      const total = await commentModel.getBookCommentsCount(
        bookId, 
        req.user?.role === 'admin'
      );

      res.json({
        comments,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('获取图书评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取单个评论
  async getCommentById(req, res) {
    try {
      const { id } = req.params;
      const comment = await commentModel.findById(id);

      if (!comment) {
        return res.status(404).json({ message: '评论不存在' });
      }

      // 非管理员不能查看隐藏的评论
      if (!comment.is_visible && req.user?.role !== 'admin') {
        return res.status(404).json({ message: '评论不存在' });
      }

      res.json(comment);
    } catch (error) {
      console.error('获取评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 更新评论
  async updateComment(req, res) {
    try {
      const { id } = req.params;
      const { content } = req.body;
      const userId = req.user.id;

      // 验证评论是否存在
      const comment = await commentModel.findById(id);
      if (!comment) {
        return res.status(404).json({ message: '评论不存在' });
      }

      // 验证是否是评论作者
      if (comment.user_id !== userId) {
        return res.status(403).json({ message: '无权限修改此评论' });
      }

      const success = await commentModel.update(id, content);
      if (!success) {
        return res.status(400).json({ message: '更新失败' });
      }

      const updatedComment = await commentModel.findById(id);
      res.json({
        message: '评论更新成功',
        comment: updatedComment
      });
    } catch (error) {
      console.error('更新评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 删除评论
  async deleteComment(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const isAdmin = req.user?.role === 'admin';

      // 验证评论是否存在
      const comment = await commentModel.findById(id);
      if (!comment) {
        return res.status(404).json({ message: '评论不存在' });
      }

      // 验证是否是评论作者或管理员
      if (comment.user_id !== userId && !isAdmin) {
        return res.status(403).json({ message: '无权限删除此评论' });
      }

      const success = await commentModel.delete(id);
      if (!success) {
        return res.status(400).json({ message: '删除失败' });
      }

      res.json({ message: '评论已删除' });
    } catch (error) {
      console.error('删除评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员切换评论可见性
  async toggleCommentVisibility(req, res) {
    try {
      const { id } = req.params;
      const { isVisible } = req.body;

      // 验证评论是否存在
      const comment = await commentModel.findById(id);
      if (!comment) {
        return res.status(404).json({ message: '评论不存在' });
      }

      const success = await commentModel.toggleVisibility(id, isVisible);
      if (!success) {
        return res.status(400).json({ message: '操作失败' });
      }

      const updatedComment = await commentModel.findById(id);
      res.json({
        message: isVisible ? '评论已显示' : '评论已隐藏',
        comment: updatedComment
      });
    } catch (error) {
      console.error('切换评论可见性错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 管理员获取所有评论
  async getAllComments(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const keyword = req.query.keyword || '';
      const userId = req.query.userId ? parseInt(req.query.userId) : null;
      const bookId = req.query.bookId ? parseInt(req.query.bookId) : null;

      const options = {
        page,
        limit,
        keyword,
        userId,
        bookId
      };

      const comments = await commentModel.findAll(options);
      const total = await commentModel.getTotalCount(options);

      res.json({
        comments,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('获取所有评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  // 获取用户的评论列表
  async getUserComments(req, res) {
    try {
      const userId = req.user.id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const offset = (page - 1) * limit;

      const comments = await commentModel.getUserComments(userId, limit, offset);
      res.json(comments);
    } catch (error) {
      console.error('获取用户评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = commentController;
