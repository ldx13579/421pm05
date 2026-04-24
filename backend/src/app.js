const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const bookRoutes = require('./routes/bookRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const ratingRoutes = require('./routes/ratingRoutes');
const commentRoutes = require('./routes/commentRoutes');
const recommendationRoutes = require('./routes/recommendationRoutes');
const tagRoutes = require('./routes/tagRoutes');
const readingStatusRoutes = require('./routes/readingStatusRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

app.use('/api/users', userRoutes);
app.use('/api/admins', adminRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/reading-status', readingStatusRoutes);
app.use('/api/upload', uploadRoutes);

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    message: '图书推荐系统后端服务运行正常'
  });
});

app.use('*', (req, res) => {
  res.status(404).json({ message: '请求的资源不存在' });
});

app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ 
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.listen(PORT, () => {
  console.log(`\n========================================`);
  console.log(`  图书推荐系统后端服务已启动`);
  console.log(`  服务地址: http://localhost:${PORT}`);
  console.log(`  API地址: http://localhost:${PORT}/api`);
  console.log(`  健康检查: http://localhost:${PORT}/api/health`);
  console.log(`========================================\n`);
  console.log(`默认管理员账户:`);
  console.log(`  用户名: admin`);
  console.log(`  密码: admin123`);
  console.log(`\n请确保数据库已初始化，运行: node src/config/initDB.js`);
  console.log(`\n请先安装 multer: npm install multer`);
});

module.exports = app;
