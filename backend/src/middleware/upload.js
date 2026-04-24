const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../../public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const ext = path.extname(file.originalname);
    const filename = `${timestamp}-${randomStr}${ext}`;
    cb(null, filename);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('只允许上传图片文件 (jpeg, jpg, png, gif, webp)'));
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: fileFilter
});

const uploadMiddleware = {
  single: (fieldName) => {
    return (req, res, next) => {
      const uploadSingle = upload.single(fieldName);
      uploadSingle(req, res, (err) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
              message: '文件大小超过限制，最大允许 5MB'
            });
          }
          return res.status(400).json({
            message: `文件上传错误: ${err.message}`
          });
        } else if (err) {
          return res.status(400).json({
            message: err.message
          });
        }
        next();
      });
    };
  },

  multiple: (fieldName, maxCount = 5) => {
    return (req, res, next) => {
      const uploadMultiple = upload.array(fieldName, maxCount);
      uploadMultiple(req, res, (err) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
              message: '文件大小超过限制，最大允许 5MB'
            });
          }
          if (err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
              message: `文件数量超过限制，最多允许 ${maxCount} 个文件`
            });
          }
          return res.status(400).json({
            message: `文件上传错误: ${err.message}`
          });
        } else if (err) {
          return res.status(400).json({
            message: err.message
          });
        }
        next();
      });
    };
  }
};

module.exports = uploadMiddleware;
