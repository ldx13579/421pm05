<template>
  <div class="book-detail-page">
    <HomeHeader />

    <el-main class="main-content">
      <div class="container">
        <!-- 面包屑 -->
        <el-breadcrumb separator="/" class="breadcrumb">
          <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
          <el-breadcrumb-item :to="{ path: '/books' }">图书列表</el-breadcrumb-item>
          <el-breadcrumb-item>{{ book?.title }}</el-breadcrumb-item>
        </el-breadcrumb>

        <!-- 加载中 -->
        <el-skeleton v-if="loading" :rows="10" animated />

        <div v-else-if="book" class="book-detail">
          <!-- 图书信息 -->
          <el-card class="info-card">
            <el-row :gutter="30">
              <el-col :span="6">
                <div class="book-cover-wrapper">
                  <img :src="book.cover_image || defaultCover" :alt="book.title" class="book-cover" />
                </div>
              </el-col>
              <el-col :span="18">
                <h1 class="book-title">{{ book.title }}</h1>
                <div class="book-meta">
                  <div class="meta-item">
                    <span class="label">作者：</span>
                    <span class="value">{{ book.author }}</span>
                  </div>
                  <div class="meta-item" v-if="book.publisher">
                    <span class="label">出版社：</span>
                    <span class="value">{{ book.publisher }}</span>
                  </div>
                  <div class="meta-item" v-if="book.publish_date">
                    <span class="label">出版日期：</span>
                    <span class="value">{{ book.publish_date }}</span>
                  </div>
                  <div class="meta-item" v-if="book.isbn">
                    <span class="label">ISBN：</span>
                    <span class="value">{{ book.isbn }}</span>
                  </div>
                  <div class="meta-item" v-if="book.pages">
                    <span class="label">页数：</span>
                    <span class="value">{{ book.pages }} 页</span>
                  </div>
                  <div class="meta-item" v-if="book.category_name">
                    <span class="label">分类：</span>
                    <el-tag size="small" type="primary">{{ book.category_name }}</el-tag>
                  </div>
                </div>

                <!-- 评分区域 -->
                <div class="rating-section">
                  <div class="rating-display">
                    <span class="rating-label">评分</span>
                    <div class="rating-value">
                      <el-rate v-model="ratingDisplay" disabled :max="5" :show-text="false" />
                      <span class="rating-number">{{ book.average_rating || 0 }}</span>
                      <span class="rating-count">({{ book.rating_count || 0 }}人评分)</span>
                    </div>
                  </div>

                  <!-- 用户评分 -->
                  <div v-if="userStore.isLoggedIn" class="user-rating">
                    <span class="rating-label">我的评分：</span>
                    <el-rate
                      v-model="userRating"
                      :max="5"
                      :show-text="false"
                      @change="handleRating"
                    />
                    <el-button
                      v-if="userRating > 0"
                      type="text"
                      size="small"
                      @click="handleDeleteRating"
                    >
                      取消评分
                    </el-button>
                  </div>
                </div>

                <!-- 操作按钮 -->
                <div class="action-buttons">
                  <el-button
                    :type="book.isFavorited ? 'warning' : 'primary'"
                    :icon="book.isFavorited ? 'Star' : 'Plus'"
                    size="large"
                    @click="toggleFavorite"
                  >
                    {{ book.isFavorited ? '已收藏' : '加入收藏' }}
                  </el-button>
                  <el-button type="success" icon="Edit" size="large" @click="showCommentDialog = true">
                    写评论
                  </el-button>
                </div>
              </el-col>
            </el-row>

            <!-- 简介 -->
            <div class="book-description" v-if="book.description">
              <h3>内容简介</h3>
              <p>{{ book.description }}</p>
            </div>
          </el-card>

          <!-- 评论区域 -->
          <el-card class="comments-card">
            <template #header>
              <div class="card-header">
                <span>评论 ({{ commentsTotal }})</span>
                <el-button type="primary" link icon="Edit" @click="showCommentDialog = true">
                  写评论
                </el-button>
              </div>
            </template>

            <el-empty v-if="comments.length === 0" description="暂无评论" />

            <div v-else class="comments-list">
              <div v-for="comment in comments" :key="comment.id" class="comment-item">
                <div class="comment-header">
                  <el-avatar :size="40" class="comment-avatar">
                    {{ comment.nickname?.[0] || comment.username?.[0] }}
                  </el-avatar>
                  <div class="comment-info">
                    <span class="comment-author">{{ comment.nickname || comment.username }}</span>
                    <span class="comment-time">{{ formatDate(comment.created_at) }}</span>
                  </div>
                  <div class="comment-actions" v-if="comment.user_id === userStore.user?.id">
                    <el-button type="text" size="small" @click="editComment(comment)">编辑</el-button>
                    <el-button type="text" size="small" class="danger" @click="deleteComment(comment.id)">删除</el-button>
                  </div>
                </div>
                <div class="comment-content">{{ comment.content }}</div>
              </div>
            </div>

            <div class="pagination-container" v-if="commentsTotal > commentsPageSize">
              <el-pagination
                v-model:current-page="commentsPage"
                :page-size="commentsPageSize"
                :total="commentsTotal"
                layout="prev, pager, next"
                @current-change="loadComments"
              />
            </div>
          </el-card>
        </div>

        <el-empty v-else description="图书不存在" />
      </div>
    </el-main>

    <HomeFooter />

    <!-- 评论弹窗 -->
    <el-dialog
      v-model="showCommentDialog"
      :title="editingComment ? '编辑评论' : '写评论'"
      width="500px"
    >
      <el-form :model="commentForm" label-position="top">
        <el-form-item label="评论内容">
          <el-input
            v-model="commentForm.content"
            type="textarea"
            :rows="6"
            placeholder="请输入您的评论..."
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCommentDialog = false">取消</el-button>
        <el-button type="primary" :loading="submittingComment" @click="submitComment">
          提交
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Star, Plus, Edit } from '@element-plus/icons-vue'
import HomeHeader from '@/components/HomeHeader.vue'
import HomeFooter from '@/components/HomeFooter.vue'
import { getBookById } from '@/api/book'
import { addFavorite, removeFavorite } from '@/api/favorite'
import { getUserRating, upsertRating, deleteRating } from '@/api/rating'
import { getBookComments, createComment, updateComment, deleteComment } from '@/api/comment'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const defaultCover = 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=book%20cover%20placeholder%20minimalist%20design&image_size=square'

const loading = ref(true)
const book = ref(null)
const userRating = ref(0)
const ratingDisplay = computed(() => Math.round(book.value?.average_rating || 0))

const showCommentDialog = ref(false)
const submittingComment = ref(false)
const editingComment = ref(null)
const commentForm = reactive({
  content: ''
})

const comments = ref([])
const commentsPage = ref(1)
const commentsPageSize = ref(10)
const commentsTotal = ref(0)

const bookId = computed(() => route.params.id)

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const loadBook = async () => {
  loading.value = true
  try {
    book.value = await getBookById(bookId.value)
    
    // 如果已登录，加载用户评分
    if (userStore.isLoggedIn) {
      try {
        const rating = await getUserRating(bookId.value)
        if (rating) {
          userRating.value = rating.rating
        }
      } catch (e) {
        console.error('加载用户评分失败:', e)
      }
    }
  } catch (error) {
    console.error('加载图书详情失败:', error)
  } finally {
    loading.value = false
  }
}

const loadComments = async () => {
  try {
    const res = await getBookComments(bookId.value, {
      page: commentsPage.value,
      limit: commentsPageSize.value
    })
    comments.value = res.comments
    commentsTotal.value = res.pagination.total
  } catch (error) {
    console.error('加载评论失败:', error)
  }
}

const toggleFavorite = async () => {
  if (!userStore.isLoggedIn) {
    router.push('/login')
    return
  }

  try {
    if (book.value.isFavorited) {
      await removeFavorite(bookId.value)
      book.value.isFavorited = false
      ElMessage.success('已取消收藏')
    } else {
      await addFavorite(bookId.value)
      book.value.isFavorited = true
      ElMessage.success('收藏成功')
    }
  } catch (error) {
    console.error('操作收藏失败:', error)
  }
}

const handleRating = async (val) => {
  try {
    await upsertRating(parseInt(bookId.value), val)
    ElMessage.success('评分成功')
    loadBook()
  } catch (error) {
    console.error('评分失败:', error)
  }
}

const handleDeleteRating = async () => {
  try {
    await ElMessageBox.confirm('确定要取消评分吗？', '提示', {
      type: 'warning'
    })
    await deleteRating(bookId.value)
    userRating.value = 0
    ElMessage.success('已取消评分')
    loadBook()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('取消评分失败:', error)
    }
  }
}

const editComment = (comment) => {
  editingComment.value = comment
  commentForm.content = comment.content
  showCommentDialog.value = true
}

const submitComment = async () => {
  if (!commentForm.content.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }

  submittingComment.value = true
  try {
    if (editingComment.value) {
      await updateComment(editingComment.value.id, commentForm.content.trim())
      ElMessage.success('评论更新成功')
    } else {
      await createComment({
        bookId: parseInt(bookId.value),
        content: commentForm.content.trim()
      })
      ElMessage.success('评论发表成功')
    }
    showCommentDialog.value = false
    editingComment.value = null
    commentForm.content = ''
    loadComments()
  } catch (error) {
    console.error('提交评论失败:', error)
  } finally {
    submittingComment.value = false
  }
}

const deleteComment = async (commentId) => {
  try {
    await ElMessageBox.confirm('确定要删除这条评论吗？', '提示', {
      type: 'warning'
    })
    await deleteComment(commentId)
    ElMessage.success('评论已删除')
    loadComments()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除评论失败:', error)
    }
  }
}

onMounted(() => {
  loadBook()
  loadComments()
})
</script>

<style scoped>
.book-detail-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

.main-content {
  flex: 1;
  padding: 30px 0;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.breadcrumb {
  margin-bottom: 20px;
}

.info-card {
  margin-bottom: 20px;
}

.book-cover-wrapper {
  width: 100%;
  aspect-ratio: 3/4;
  background: #f5f5f5;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.book-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.book-title {
  margin: 0 0 20px 0;
  font-size: 24px;
  color: #303133;
}

.book-meta {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.meta-item {
  display: flex;
  align-items: center;
}

.meta-item .label {
  color: #909399;
  margin-right: 8px;
}

.meta-item .value {
  color: #303133;
  font-weight: 500;
}

.rating-section {
  background: #f5f7fa;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
}

.rating-display {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
}

.rating-label {
  font-weight: 600;
  color: #606266;
  margin-right: 15px;
}

.rating-value {
  display: flex;
  align-items: center;
  gap: 10px;
}

.rating-number {
  font-size: 24px;
  font-weight: bold;
  color: #f59e0b;
}

.rating-count {
  color: #909399;
  font-size: 14px;
}

.user-rating {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 15px;
  border-top: 1px solid #e4e7ed;
}

.action-buttons {
  display: flex;
  gap: 15px;
}

.book-description {
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #e4e7ed;
}

.book-description h3 {
  margin: 0 0 15px 0;
  font-size: 16px;
  color: #303133;
}

.book-description p {
  margin: 0;
  line-height: 1.8;
  color: #606266;
}

.comments-card {
  margin-top: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
}

.comments-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.comment-item {
  padding-bottom: 20px;
  border-bottom: 1px solid #e4e7ed;
}

.comment-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.comment-header {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.comment-avatar {
  background: #409eff;
}

.comment-info {
  margin-left: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.comment-author {
  font-weight: 600;
  color: #303133;
}

.comment-time {
  font-size: 12px;
  color: #909399;
}

.comment-actions {
  margin-left: auto;
}

.comment-actions .danger {
  color: #f56c6c;
}

.comment-content {
  color: #606266;
  line-height: 1.6;
  padding-left: 52px;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}
</style>
