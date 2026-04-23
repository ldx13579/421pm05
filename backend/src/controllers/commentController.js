const commentModel = require('../models/commentModel');
const bookModel = require('../models/bookModel');
const { validationResult } = require('express-validator');

const commentController = {
  async createComment(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          message: '数据验证失败', 
          errors: errors.array() 
        });
      }

      const { bookId, content, parentId } = req.body;
      const userId = req.user.id;

      const book = await bookModel.findById(bookId);
      if (!book) {
        return res.status(404).json({ message: '图书不存在' });
      }

      const commentId = await commentModel.create(userId, bookId, content, parentId || null);
      const comment = await commentModel.findById(commentId);

      res.status(201).json({
        message: parentId ? '回复发表成功' : '评论发表成功',
        comment
      });
    } catch (error) {
      console.error('创建评论错误:', error);
      if (error.message === '父评论不存在') {
        return res.status(404).json({ message: '父评论不存在' });
      }
      if (error.message === '父评论不属于该图书') {
        return res.status(400).json({ message: '父评论不属于该图书' });
      }
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getBookComments(req, res) {
    try {
      const { bookId } = req.params;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const includeReplies = req.query.includeReplies === 'true';

      const options = {
        page,
        limit,
        includeHidden: req.user?.role === 'admin'
      };

      const comments = await commentModel.getBookComments(bookId, options);
      const total = await commentModel.getBookCommentsCount(
        bookId, 
        req.user?.role === 'admin'
      );

      const commentsWithReplies = [];
      for (const comment of comments) {
        const commentData = { ...comment };
        
        if (includeReplies) {
          const replies = await commentModel.getReplies(comment.id, { page: 1, limit: 10 });
          commentData.replies = replies;
          commentData.reply_count = replies.length;
        }
        
        if (req.user) {
          commentData.is_liked = await commentModel.isLiked(req.user.id, comment.id);
        } else {
          commentData.is_liked = false;
        }
        
        commentsWithReplies.push(commentData);
      }

      res.json({
        comments: commentsWithReplies,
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

  async getCommentReplies(req, res) {
    try {
      const { commentId } = req.params;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      const comment = await commentModel.findById(commentId);
      if (!comment) {
        return res.status(404).json({ message: '评论不存在' });
      }

      const replies = await commentModel.getReplies(commentId, { page, limit });
      const total = await commentModel.getRepliesCount(commentId);

      const repliesWithLikes = [];
      for (const reply of replies) {
        const replyData = { ...reply };
        if (req.user) {
          replyData.is_liked = await commentModel.isLiked(req.user.id, reply.id);
        } else {
          replyData.is_liked = false;
        }
        repliesWithLikes.push(replyData);
      }

      res.json({
        replies: repliesWithLikes,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('获取评论回复错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getCommentById(req, res) {
    try {
      const { id } = req.params;
      const comment = await commentModel.findById(id);

      if (!comment) {
        return res.status(404).json({ message: '评论不存在' });
      }

      if (!comment.is_visible && req.user?.role !== 'admin') {
        return res.status(404).json({ message: '评论不存在' });
      }

      if (req.user) {
        comment.is_liked = await commentModel.isLiked(req.user.id, comment.id);
      }

      res.json(comment);
    } catch (error) {
      console.error('获取评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async updateComment(req, res) {
    try {
      const { id } = req.params;
      const { content } = req.body;
      const userId = req.user.id;

      const comment = await commentModel.findById(id);
      if (!comment) {
        return res.status(404).json({ message: '评论不存在' });
      }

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

  async deleteComment(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const isAdmin = req.user?.role === 'admin';

      const comment = await commentModel.findById(id);
      if (!comment) {
        return res.status(404).json({ message: '评论不存在' });
      }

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

  async toggleCommentVisibility(req, res) {
    try {
      const { id } = req.params;
      const { isVisible } = req.body;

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

  async getUserComments(req, res) {
    try {
      const userId = req.user.id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const offset = (page - 1) * limit;

      const comments = await commentModel.getUserComments(userId, limit, offset);
      
      const total = await commentModel.getTotalCount({ userId });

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
      console.error('获取用户评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async likeComment(req, res) {
    try {
      const { commentId } = req.params;
      const userId = req.user.id;

      const result = await commentModel.likeComment(userId, commentId);
      
      if (!result.liked) {
        return res.status(400).json({ message: result.message });
      }

      const likeCount = await commentModel.getLikeCount(commentId);
      
      res.json({
        message: '点赞成功',
        like_count: likeCount,
        is_liked: true
      });
    } catch (error) {
      console.error('点赞评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async unlikeComment(req, res) {
    try {
      const { commentId } = req.params;
      const userId = req.user.id;

      const result = await commentModel.unlikeComment(userId, commentId);
      
      if (!result.unliked) {
        return res.status(400).json({ message: result.message });
      }

      const likeCount = await commentModel.getLikeCount(commentId);
      
      res.json({
        message: '取消点赞成功',
        like_count: likeCount,
        is_liked: false
      });
    } catch (error) {
      console.error('取消点赞评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getCommentLikeStatus(req, res) {
    try {
      const { commentId } = req.params;
      const userId = req.user.id;

      const isLiked = await commentModel.isLiked(userId, commentId);
      const likeCount = await commentModel.getLikeCount(commentId);

      res.json({
        is_liked: isLiked,
        like_count: likeCount
      });
    } catch (error) {
      console.error('获取点赞状态错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getLikedComments(req, res) {
    try {
      const userId = req.user.id;
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;

      const comments = await commentModel.getLikedComments(userId, { page, limit });

      res.json({
        comments,
        pagination: {
          page,
          limit
        }
      });
    } catch (error) {
      console.error('获取点赞的评论错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  }
};

module.exports = commentController;
