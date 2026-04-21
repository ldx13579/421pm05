# 图书推荐系统部署指南

## 项目结构

```
421pm05/
├── backend/                    # 后端项目
│   ├── package.json
│   ├── .env                   # 环境配置文件
│   └── src/
│       ├── app.js             # 主入口文件
│       ├── config/
│       │   ├── database.js    # 数据库配置
│       │   └── initDB.js      # 数据库初始化脚本
│       ├── controllers/       # 控制器
│       │   ├── userController.js
│       │   ├── adminController.js
│       │   ├── bookController.js
│       │   ├── categoryController.js
│       │   ├── favoriteController.js
│       │   ├── ratingController.js
│       │   ├── commentController.js
│       │   └── recommendationController.js
│       ├── models/            # 数据模型
│       │   ├── userModel.js
│       │   ├── adminModel.js
│       │   ├── bookModel.js
│       │   ├── categoryModel.js
│       │   ├── favoriteModel.js
│       │   ├── ratingModel.js
│       │   ├── commentModel.js
│       │   └── recommendationModel.js
│       ├── routes/            # 路由
│       │   ├── userRoutes.js
│       │   ├── adminRoutes.js
│       │   ├── bookRoutes.js
│       │   ├── categoryRoutes.js
│       │   ├── favoriteRoutes.js
│       │   ├── ratingRoutes.js
│       │   ├── commentRoutes.js
│       │   └── recommendationRoutes.js
│       └── middleware/        # 中间件
│           └── auth.js        # 认证中间件
│
├── frontend/                   # 前端项目
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.js
│       ├── App.vue
│       ├── api/               # API接口
│       ├── components/        # 公共组件
│       ├── views/             # 页面视图
│       │   ├── admin/         # 后台管理页面
│       │   └── ...            # 用户端页面
│       ├── router/            # 路由配置
│       ├── store/             # 状态管理
│       └── utils/             # 工具函数
│
├── LICENSE
└── README.md
```

## 环境要求

- Node.js >= 16.0.0
- MySQL >= 5.7 或 MySQL >= 8.0
- npm 或 yarn 或 pnpm

## 部署步骤

### 1. 安装 Node.js 环境

如果尚未安装 Node.js，请从官网下载安装：
https://nodejs.org/

验证安装：
```bash
node --version
npm --version
```

### 2. 安装 MySQL 数据库

如果尚未安装 MySQL，请从官网下载安装：
https://dev.mysql.com/downloads/mysql/

安装完成后，确保 MySQL 服务正在运行。

### 3. 配置数据库

修改 `backend/.env` 文件中的数据库连接配置：

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=你的数据库密码
DB_NAME=book_recommendation
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
```

**注意**：
- `DB_PASSWORD` 改为你的 MySQL root 用户密码
- `JWT_SECRET` 建议修改为一个随机的安全密钥

### 4. 安装后端依赖

```bash
cd backend
npm install
```

### 5. 初始化数据库

确保 MySQL 服务已启动，然后运行初始化脚本：

```bash
cd backend
node src/config/initDB.js
```

这将：
- 创建 `book_recommendation` 数据库
- 创建所有必要的数据表
- 插入初始数据（分类、示例图书、默认管理员账户）

初始化完成后，你将看到：
```
数据库初始化完成！
默认管理员账户: admin / admin123
```

### 6. 启动后端服务

开发模式（使用 nodemon，代码更改自动重启）：
```bash
cd backend
npm run dev
```

生产模式：
```bash
cd backend
npm start
```

服务启动后，访问 http://localhost:3000/api/health 验证服务是否正常运行。

### 7. 安装前端依赖

```bash
cd frontend
npm install
```

### 8. 启动前端开发服务器

```bash
cd frontend
npm run dev
```

前端服务将在 http://localhost:5173/ 启动。

### 9. 访问系统

- **用户端**：http://localhost:5173/
- **后台管理**：http://localhost:5173/admin

## 默认账户

### 管理员账户
- 用户名：`admin`
- 密码：`admin123`

首次登录后建议修改密码。

### 测试用户账户
你可以通过注册页面创建新用户账户进行测试。

## 功能模块

### 用户端模块
- ✅ 用户注册/登录
- ✅ 修改个人信息
- ✅ 修改密码
- ✅ 浏览图书列表
- ✅ 按书名/作者搜索图书
- ✅ 按分类筛选图书
- ✅ 查看图书详情
- ✅ 收藏图书
- ✅ 给图书打分（1-5星）
- ✅ 写评论
- ✅ 编辑/删除自己的评论
- ✅ 查看个性化推荐
- ✅ 我的收藏列表
- ✅ 我的评论列表

### 后台管理模块
- ✅ 管理员登录
- ✅ 仪表盘（数据统计）
- ✅ 图书管理（增删改查）
- ✅ 分类管理（增删改查）
- ✅ 用户管理（查看、删除、提升/取消管理员）
- ✅ 评论管理（查看、隐藏/显示、删除）
- ✅ 推荐效果数据查看

## API 接口说明

### 基础路径
后端 API 基础路径：`http://localhost:3000/api`

### 认证方式
需要认证的接口需要在请求头中携带 JWT token：
```
Authorization: Bearer <token>
```

### 主要接口

#### 用户相关
- `POST /api/users/register` - 用户注册
- `POST /api/users/login` - 用户登录
- `GET /api/users/profile` - 获取当前用户信息
- `PUT /api/users/profile` - 更新用户信息
- `PUT /api/users/password` - 修改密码

#### 管理员相关
- `POST /api/admins/login` - 管理员登录

#### 图书相关
- `GET /api/books` - 获取图书列表
- `GET /api/books/:id` - 获取图书详情
- `GET /api/books/popular` - 获取热门图书
- `GET /api/books/latest` - 获取最新图书
- `POST /api/books` - 添加图书（管理员）
- `PUT /api/books/:id` - 更新图书（管理员）
- `DELETE /api/books/:id` - 删除图书（管理员）

#### 分类相关
- `GET /api/categories` - 获取所有分类
- `POST /api/categories` - 添加分类（管理员）
- `PUT /api/categories/:id` - 更新分类（管理员）
- `DELETE /api/categories/:id` - 删除分类（管理员）

#### 收藏相关
- `GET /api/favorites` - 获取用户收藏列表
- `GET /api/favorites/check/:bookId` - 检查是否已收藏
- `POST /api/favorites` - 添加收藏
- `DELETE /api/favorites/:bookId` - 取消收藏

#### 评分相关
- `GET /api/ratings/book/:bookId` - 获取图书评分
- `POST /api/ratings` - 添加/更新评分
- `DELETE /api/ratings/:bookId` - 删除评分

#### 评论相关
- `GET /api/comments/book/:bookId` - 获取图书评论
- `POST /api/comments` - 发表评论
- `PUT /api/comments/:id` - 更新评论
- `DELETE /api/comments/:id` - 删除评论

#### 推荐相关
- `GET /api/recommendations` - 获取推荐图书
- `POST /api/recommendations/refresh` - 刷新推荐
- `GET /api/recommendations/stats` - 推荐统计（管理员）

## 常见问题

### 1. 数据库连接失败
- 检查 MySQL 服务是否启动
- 检查 `backend/.env` 中的数据库配置是否正确
- 确认数据库密码正确

### 2. 端口被占用
- 检查端口 3000（后端）和 5173（前端）是否被其他程序占用
- 可以修改 `backend/.env` 中的 `PORT` 字段修改后端端口
- 可以修改 `frontend/vite.config.js` 中的 `server.port` 修改前端端口

### 3. 图片无法加载
- 项目使用外部图片链接，需要网络连接
- 如果网络受限，可以修改为本地图片路径

### 4. 推荐功能不生效
- 推荐功能需要用户有评分或收藏记录才能生成个性化推荐
- 如果没有用户行为数据，会返回热门图书作为默认推荐

## 技术栈

### 后端
- Node.js + Express
- MySQL（mysql2 驱动）
- JWT（jsonwebtoken）- 身份认证
- bcryptjs - 密码加密
- cors - 跨域支持
- express-validator - 数据验证

### 前端
- Vue 3
- Vue Router 4 - 路由
- Pinia - 状态管理
- Element Plus - UI 组件库
- Axios - HTTP 客户端
- Vite - 构建工具

## 数据库表结构

### 主要数据表

1. **users** - 用户表
   - id, username, email, password, nickname, avatar, bio, role, created_at, updated_at

2. **admins** - 管理员表
   - id, username, password, email, created_at, updated_at

3. **books** - 图书表
   - id, title, author, publisher, publish_date, isbn, category_id, description, cover_image, pages, average_rating, rating_count, created_at, updated_at

4. **categories** - 分类表
   - id, name, description, created_at, updated_at

5. **favorites** - 收藏表
   - id, user_id, book_id, created_at

6. **ratings** - 评分表
   - id, user_id, book_id, rating, created_at, updated_at

7. **comments** - 评论表
   - id, user_id, book_id, content, is_visible, created_at, updated_at

8. **recommendations** - 推荐记录表
   - id, user_id, book_id, score, reason, created_at

## 生产环境部署

### 1. 构建前端项目

```bash
cd frontend
npm run build
```

构建产物将生成在 `frontend/dist` 目录。

### 2. 部署静态文件
可以使用 Nginx、Apache 等 Web 服务器部署前端静态文件。

### 3. 使用 PM2 管理后端进程

安装 PM2：
```bash
npm install -g pm2
```

启动后端服务：
```bash
cd backend
pm2 start src/app.js --name "book-recommendation-api"
```

常用 PM2 命令：
```bash
pm2 list              # 查看进程列表
pm2 logs              # 查看日志
pm2 restart book-recommendation-api  # 重启服务
pm2 stop book-recommendation-api     # 停止服务
```

## 许可证

MIT License
