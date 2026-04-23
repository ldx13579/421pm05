const fs = require('fs');
const path = require('path');

const uploadController = {
  async uploadImage(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: '请选择要上传的图片'
        });
      }

      const fileUrl = `/uploads/${req.file.filename}`;

      res.json({
        message: '上传成功',
        data: {
          filename: req.file.filename,
          originalName: req.file.originalname,
          size: req.file.size,
          mimetype: req.file.mimetype,
          url: fileUrl
        }
      });
    } catch (error) {
      console.error('上传图片错误:', error);
      res.status(500).json({
        message: '上传失败，请重试'
      });
    }
  },

  async uploadMultipleImages(req, res) {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          message: '请选择要上传的图片'
        });
      }

      const uploadedFiles = req.files.map(file => ({
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
        url: `/uploads/${file.filename}`
      }));

      res.json({
        message: '上传成功',
        count: uploadedFiles.length,
        data: uploadedFiles
      });
    } catch (error) {
      console.error('上传多张图片错误:', error);
      res.status(500).json({
        message: '上传失败，请重试'
      });
    }
  },

  async deleteImage(req, res) {
    try {
      const { filename } = req.params;

      if (!filename) {
        return res.status(400).json({
          message: '请提供要删除的文件名'
        });
      }

      const uploadDir = path.join(__dirname, '../../public/uploads');
      const filePath = path.join(uploadDir, filename);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({
          message: '文件不存在'
        });
      }

      fs.unlinkSync(filePath);

      res.json({
        message: '删除成功'
      });
    } catch (error) {
      console.error('删除图片错误:', error);
      res.status(500).json({
        message: '删除失败，请重试'
      });
    }
  },

  async uploadBookCover(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: '请选择要上传的封面图片'
        });
      }

      const fileUrl = `/uploads/${req.file.filename}`;

      res.json({
        message: '封面上传成功',
        data: {
          filename: req.file.filename,
          originalName: req.file.originalname,
          size: req.file.size,
          mimetype: req.file.mimetype,
          url: fileUrl,
          cover_image: fileUrl
        }
      });
    } catch (error) {
      console.error('上传图书封面错误:', error);
      res.status(500).json({
        message: '上传失败，请重试'
      });
    }
  }
};

module.exports = uploadController;
