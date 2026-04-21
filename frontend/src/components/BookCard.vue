<template>
  <el-card class="book-card" shadow="hover" @click="handleClick">
    <div class="book-image">
      <img :src="book.cover_image || defaultCover" :alt="book.title" class="book-cover" />
      <div v-if="showFavorite && userStore.isLoggedIn" class="favorite-icon" @click.stop="toggleFavorite">
        <el-icon :size="20" :color="book.isFavorited ? '#f56c6c' : '#c0c4cc'">
          <component :is="book.isFavorited ? 'Star' : 'Star'" :fill="book.isFavorited ? '#f56c6c' : 'transparent'" />
        </el-icon>
      </div>
    </div>
    <div class="book-info">
      <h4 class="book-title" :title="book.title">{{ book.title }}</h4>
      <p class="book-author">{{ book.author }}</p>
      <div class="book-meta">
        <div class="rating" v-if="book.average_rating > 0">
          <el-rate v-model="ratingDisplay" disabled :max="5" :show-text="false" :text-color="#ff9900" />
          <span class="rating-text">{{ book.average_rating }}</span>
        </div>
        <div class="rating" v-else>
          <span class="no-rating">暂无评分</span>
        </div>
        <div class="category" v-if="book.category_name">
          <el-tag size="small" type="info">{{ book.category_name }}</el-tag>
        </div>
      </div>
    </div>
  </el-card>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useUserStore } from '@/store'
import { ElMessage } from 'element-plus'
import { Star } from '@element-plus/icons-vue'
import { addFavorite, removeFavorite } from '@/api/favorite'

const props = defineProps({
  book: {
    type: Object,
    required: true
  },
  showFavorite: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['click'])

const userStore = useUserStore()

const defaultCover = 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=book%20cover%20placeholder%20minimalist%20design&image_size=square'

const ratingDisplay = computed(() => {
  return Math.round(props.book.average_rating) || 0
})

const handleClick = () => {
  emit('click')
}

const toggleFavorite = async () => {
  try {
    if (props.book.isFavorited) {
      await removeFavorite(props.book.id)
      props.book.isFavorited = false
      ElMessage.success('已取消收藏')
    } else {
      await addFavorite(props.book.id)
      props.book.isFavorited = true
      ElMessage.success('收藏成功')
    }
  } catch (error) {
    console.error('操作收藏失败:', error)
  }
}
</script>

<style scoped>
.book-card {
  cursor: pointer;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.book-image {
  position: relative;
  height: 200px;
  overflow: hidden;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
}

.book-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.favorite-icon {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s;
}

.favorite-icon:hover {
  transform: scale(1.1);
}

.book-info {
  padding: 15px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.book-title {
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 8px 0;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  line-height: 1.4;
  height: 42px;
}

.book-author {
  font-size: 13px;
  color: #606266;
  margin: 0 0 10px 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.book-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
}

.rating {
  display: flex;
  align-items: center;
  gap: 5px;
}

.rating-text {
  font-size: 13px;
  color: #f59e0b;
  font-weight: 500;
}

.no-rating {
  font-size: 12px;
  color: #909399;
}

.category {
  margin-left: auto;
}
</style>
