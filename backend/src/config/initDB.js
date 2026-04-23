const mysql = require('mysql2/promise');
require('dotenv').config();

const createDatabaseAndTables = async () => {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      multipleStatements: true
    });

    const dbName = process.env.DB_NAME || 'book_recommendation';

    // 创建数据库
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await connection.query(`USE \`${dbName}\`;`);

    // 创建分类表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建标签表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS tags (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        color VARCHAR(7) DEFAULT '#3b82f6',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建用户表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        email VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        nickname VARCHAR(50) NOT NULL UNIQUE,
        avatar VARCHAR(255),
        bio TEXT,
        role ENUM('user', 'admin') DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建图书表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS books (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        author VARCHAR(100) NOT NULL,
        publisher VARCHAR(100),
        publish_date DATE,
        isbn VARCHAR(20),
        category_id INT,
        description TEXT,
        cover_image VARCHAR(255),
        pages INT,
        average_rating DECIMAL(3,2) DEFAULT 0.00,
        rating_count INT DEFAULT 0,
        favorite_count INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建图书标签关联表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS book_tags (
        id INT AUTO_INCREMENT PRIMARY KEY,
        book_id INT NOT NULL,
        tag_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_book_tag (book_id, tag_id),
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建收藏表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS favorites (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        book_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_book (user_id, book_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建阅读状态表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS reading_status (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        book_id INT NOT NULL,
        status ENUM('want_to_read', 'reading', 'read') NOT NULL DEFAULT 'want_to_read',
        progress INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_book (user_id, book_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建评分表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS ratings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        book_id INT NOT NULL,
        rating TINYINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_book (user_id, book_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建评论表（支持回复）
    await connection.query(`
      CREATE TABLE IF NOT EXISTS comments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        book_id INT NOT NULL,
        parent_id INT DEFAULT NULL,
        content TEXT NOT NULL,
        like_count INT DEFAULT 0,
        is_visible BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
        FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建评论点赞表
    await connection.query(`
      CREATE TABLE IF NOT EXISTS comment_likes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        comment_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_comment (user_id, comment_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建推荐记录表（增强版，支持推荐源追踪）
    await connection.query(`
      CREATE TABLE IF NOT EXISTS recommendations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        book_id INT NOT NULL,
        score DECIMAL(5,2) NOT NULL,
        reason VARCHAR(255),
        source ENUM('collaborative', 'category', 'favorite', 'tag', 'popular', 'admin') DEFAULT 'collaborative',
        position INT,
        is_displayed BOOLEAN DEFAULT FALSE,
        displayed_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_book (user_id, book_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建推荐展示记录表（追踪哪些推荐被展示给用户）
    await connection.query(`
      CREATE TABLE IF NOT EXISTS recommendation_impressions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        recommendation_id INT,
        book_id INT NOT NULL,
        position INT,
        source ENUM('collaborative', 'category', 'favorite', 'tag', 'popular', 'admin'),
        page VARCHAR(100) DEFAULT 'home',
        session_id VARCHAR(255),
        ip_address VARCHAR(45),
        user_agent VARCHAR(500),
        view_duration INT DEFAULT 0,
        is_visible BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (recommendation_id) REFERENCES recommendations(id) ON DELETE SET NULL,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
        INDEX idx_user_id (user_id),
        INDEX idx_book_id (book_id),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建推荐反馈记录表（追踪用户对推荐的行为反馈）
    await connection.query(`
      CREATE TABLE IF NOT EXISTS recommendation_feedbacks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        recommendation_id INT,
        book_id INT NOT NULL,
        impression_id INT,
        action_type ENUM('view', 'click', 'favorite', 'unfavorite', 'rating', 'add_to_reading', 'change_status', 'comment', 'share') NOT NULL,
        action_value VARCHAR(255),
        rating_value TINYINT,
        reading_status ENUM('want_to_read', 'reading', 'read'),
        page VARCHAR(100),
        session_id VARCHAR(255),
        ip_address VARCHAR(45),
        user_agent VARCHAR(500),
        response_time_ms INT,
        is_positive BOOLEAN,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (recommendation_id) REFERENCES recommendations(id) ON DELETE SET NULL,
        FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
        FOREIGN KEY (impression_id) REFERENCES recommendation_impressions(id) ON DELETE SET NULL,
        INDEX idx_user_id (user_id),
        INDEX idx_book_id (book_id),
        INDEX idx_action_type (action_type),
        INDEX idx_created_at (created_at),
        INDEX idx_is_positive (is_positive)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 创建管理员表（独立于用户表）
    await connection.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 插入默认分类数据
    const [categories] = await connection.query('SELECT COUNT(*) as count FROM categories');
    if (categories[0].count === 0) {
      const categoryData = [
        ['文学小说', '各类文学作品和小说'],
        ['科技科普', '科学技术和科普读物'],
        ['历史传记', '历史书籍和人物传记'],
        ['经济管理', '经济和管理类书籍'],
        ['艺术设计', '艺术和设计相关书籍'],
        ['哲学宗教', '哲学和宗教类书籍'],
        ['生活休闲', '生活方式和休闲娱乐书籍'],
        ['教育学习', '教育和学习参考书籍']
      ];
      
      for (const [name, desc] of categoryData) {
        await connection.query(
          'INSERT INTO categories (name, description) VALUES (?, ?)',
          [name, desc]
        );
      }
    }

    // 插入默认标签数据
    const [tags] = await connection.query('SELECT COUNT(*) as count FROM tags');
    if (tags[0].count === 0) {
      const tagData = [
        ['经典', '#3b82f6'],
        ['推荐', '#10b981'],
        ['必读', '#ef4444'],
        ['畅销', '#f59e0b'],
        ['名著', '#8b5cf6'],
        ['治愈', '#ec4899'],
        ['悬疑', '#6366f1'],
        ['科幻', '#14b8a6'],
        ['历史', '#a855f7'],
        ['哲学', '#64748b']
      ];
      
      for (const [name, color] of tagData) {
        await connection.query(
          'INSERT INTO tags (name, color) VALUES (?, ?)',
          [name, color]
        );
      }
    }

    // 插入默认管理员账户 (密码: admin123)
    const [admins] = await connection.query('SELECT COUNT(*) as count FROM admins');
    if (admins[0].count === 0) {
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await connection.query(
        'INSERT INTO admins (username, password, email) VALUES (?, ?, ?)',
        ['admin', hashedPassword, 'admin@example.com']
      );
    }

    // 插入一些示例图书数据
    const [books] = await connection.query('SELECT COUNT(*) as count FROM books');
    if (books[0].count === 0) {
      const bookData = [
        ['活着', '余华', '作家出版社', '1993-05-01', '9787506365437', 1, '《活着》讲述了农村人福贵悲惨的人生遭遇。福贵本是个阔少爷，可他嗜赌如命，终于赌光了家业。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=classic%20chinese%20literature%20book%20cover%20with%20minimalist%20design&image_size=square', 200],
        ['百年孤独', '加西亚·马尔克斯', '南海出版公司', '2011-06-01', '9787544253994', 1, '《百年孤独》是魔幻现实主义文学的代表作，描写了布恩迪亚家族七代人的传奇故事，以及加勒比海沿岸小镇马孔多的百年兴衰。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=magical%20realism%20book%20cover%20colorful%20south%20american%20style&image_size=square', 360],
        ['JavaScript高级程序设计', 'Nicholas C. Zakas', '人民邮电出版社', '2012-03-01', '9787115275790', 2, '本书是JavaScript超级畅销书的最新版，全面、深入地介绍了JavaScript语言的核心。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=javascript%20programming%20book%20cover%20modern%20tech%20design&image_size=square', 960],
        ['人类简史', '尤瓦尔·赫拉利', '中信出版社', '2014-11-01', '9787508647357', 3, '《人类简史》以独特的视角审视人类历史，从认知革命、农业革命到科学革命，讲述了人类如何登上食物链顶端。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=human%20history%20book%20cover%20ancient%20to%20modern%20evolution&image_size=square', 452],
        ['经济学原理', '曼昆', '北京大学出版社', '2015-05-01', '9787301150894', 4, '本书是经济学入门的经典教材，用通俗易懂的语言介绍了经济学的基本原理和概念。', 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=economics%20textbook%20cover%20professional%20academic%20design&image_size=square', 532]
      ];
      
      for (const [title, author, publisher, publish_date, isbn, category_id, description, cover_image, pages] of bookData) {
        await connection.query(
          'INSERT INTO books (title, author, publisher, publish_date, isbn, category_id, description, cover_image, pages) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [title, author, publisher, publish_date, isbn, category_id, description, cover_image, pages]
        );
      }
    }

    // 为示例图书添加标签
    const [bookTags] = await connection.query('SELECT COUNT(*) as count FROM book_tags');
    if (bookTags[0].count === 0) {
      // 活着 - 经典、名著
      await connection.query('INSERT IGNORE INTO book_tags (book_id, tag_id) VALUES (1, 1), (1, 5)');
      // 百年孤独 - 经典、名著、治愈
      await connection.query('INSERT IGNORE INTO book_tags (book_id, tag_id) VALUES (2, 1), (2, 5), (2, 6)');
      // JavaScript高级程序设计 - 推荐、畅销
      await connection.query('INSERT IGNORE INTO book_tags (book_id, tag_id) VALUES (3, 2), (3, 4)');
      // 人类简史 - 历史、推荐
      await connection.query('INSERT IGNORE INTO book_tags (book_id, tag_id) VALUES (4, 9), (4, 2)');
      // 经济学原理 - 必读、推荐
      await connection.query('INSERT IGNORE INTO book_tags (book_id, tag_id) VALUES (5, 3), (5, 2)');
    }

    await connection.end();
    console.log('\n========================================');
    console.log('  数据库初始化完成！');
    console.log('========================================\n');
    console.log('默认管理员账户:');
    console.log('  用户名: admin');
    console.log('  密码: admin123');
    console.log('\n新增表:');
    console.log('  - tags: 标签表');
    console.log('  - book_tags: 图书标签关联表');
    console.log('  - reading_status: 阅读状态表');
    console.log('  - comment_likes: 评论点赞表');
    console.log('  - recommendations (增强): 推荐记录表，新增 source、position、is_displayed 字段');
    console.log('  - recommendation_impressions: 推荐展示记录表（追踪展示）');
    console.log('  - recommendation_feedbacks: 推荐反馈记录表（追踪用户行为）');
    console.log('\n新增功能:');
    console.log('  1. 个性化推荐（结合评分和收藏，4种推荐算法混合）');
    console.log('  2. 热门排行榜（周/月/全部，按评分/收藏）');
    console.log('  3. 阅读状态标记（想读/在读/已读）');
    console.log('  4. 图书标签系统（管理员管理，用户筛选）');
    console.log('  5. 评论点赞与回复');
    console.log('  6. 图片上传功能（图书封面）');
    console.log('  7. 推荐效果追踪（展示记录、反馈记录、效果统计）');
  } catch (error) {
    console.error('数据库初始化失败:', error);
    process.exit(1);
  }
};

// 如果直接运行此文件，则执行初始化
if (require.main === module) {
  createDatabaseAndTables();
}

module.exports = createDatabaseAndTables;
