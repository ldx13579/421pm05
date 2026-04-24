<template>
  <div class="my-comments-page">
    <HomeHeader />

    <el-main class="main-content">
      <div class="container">
        <div class="page-header">
          <h1>我的评论</h1>
        </div>

        <!-- 加载中 -->
        <el-skeleton v-if="loading" :rows="5" animated />

        <!-- 空状态 -->
        <el-empty v-else-if="comments.length === 0" description="暂无评论" />

        <!-- 评论列表 -->
        <div v-else class="comments-list">
          <div v-for="comment in comments" :key="comment.id" class="comment-item">
            <el-card>
              <div class="comment-header">
                <div class="book-info" @click="goToBookDetail(comment.book_id)">
                  <img :src="comment.cover_image || defaultCover" :alt="comment.title" class="book-cover" />
                  <div class="book-meta">
                    <h4 class="book-title">{{ comment.title }}</h4>
                    <p class="book-author">{{ comment.author }}</p>
                  </div>
                </div>
                <div class="comment-time">
                  {{ formatDate(comment.created_at) }}
                </div>
              </div>
              <div class="comment-content">
                {{ comment.content }}
              </div>
              <div class="comment-actions">
                <el-button type="text" size="small" @click="editComment(comment)">
                  <el-icon><Edit /></el-icon>
                  编辑
                </el-button>
                <el-button type="text" size="small" class="danger" @click="deleteComment(comment)">
                  <el-icon><Delete /></el-icon>
                  删除
                </el-button>
              </div>
            </el-card>
          </div>
        </div>
      </div>
    </el-main>

    <HomeFooter />

    <!-- 编辑评论弹窗 -->
    <el-dialog v-model="showEditDialog" title="编辑评论" width="500px">
      <el-input
        v-model="editForm.content"
        type="textarea"
        :rows="6"
        placeholder="请输入您的评论..."
        maxlength="500"
        show-word-limit
      />
      <template #footer>
        <el-button @click="showEditDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitEdit">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Edit, Delete } from '@element-plus/icons-vue'
import HomeHeader from '@/components/HomeHeader.vue'
import HomeFooter from '@/components/HomeFooter.vue'
import { getUserComments, updateComment, deleteComment } from '@/api/comment'

const router = useRouter()

const defaultCover = 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=book%20cover%20placeholder%20minimalist%20design&image_size=square'

const loading = ref(true)
const comments = ref([])

const showEditDialog = ref(false)
const editingComment = ref(null)
const editForm = ref({
  content: ''
})
const submitting = ref(false)

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const goToBookDetail = (bookId) => {
  router.push(`/books/${bookId}`)
}

const loadComments = async () => {
  loading.value = true
  try {
    const res = await getUserComments()
    comments.value = res
  } catch (error) {
    console.error('加载评论列表失败:', error)
  } finally {
    loading.value = false
  }
}

const editComment = (comment) => {
  editingComment.value = comment
  editForm.value.content = comment.content
  showEditDialog.value = true
}

const submitEdit = async () => {
  if (!editForm.value.content.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }

  submitting.value = true
  try {
    await updateComment(editingComment.value.id, editForm.value.content.trim())
    ElMessage.success('评论更新成功')
    showEditDialog.value = false
    loadComments()
  } catch (error) {
    console.error('更新评论失败:', error)
  } finally {
    submitting.value = false
  }
}

const deleteComment = async (comment) => {
  try {
    await ElMessageBox.confirm('确定要删除这条评论吗？', '提示', {
      type: 'warning'
    })

    await deleteComment(comment.id)
    ElMessage.success('评论已删除')
    loadComments()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除评论失败:', error)
    }
  }
}

onMounted(() => {
  loadComments()
})
</script>

<style scoped>
.my-comments-page {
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

.page-header {
  margin-bottom: 20px;
}

.page-header h1 {
  margin: 0;
  font-size: 24px;
  color: #303133;
}

.comments-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.comment-item {
  cursor: default;
}

.comment-header {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
}

.book-info {
  display: flex;
  align-items: center;
  cursor: pointer;
  flex: 1;
}

.book-cover {
  width: 60px;
  height: 80px;
  object-fit: cover;
  border-radius: 4px;
  background: #f5f5f5;
}

.book-meta {
  margin-left: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.book-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.book-author {
  margin: 0;
  font-size: 13px;
  color: #909399;
}

.comment-time {
  color: #909399;
  font-size: 13px;
}

.comment-content {
  color: #606266;
  line-height: 1.6;
  padding: 10px 0;
  border-top: 1px solid #e4e7ed;
  border-bottom: 1px solid #e4e7ed;
}

.comment-actions {
  padding-top: 10px;
}

.comment-actions .danger {
  color: #f56c6c;
}
</style>
