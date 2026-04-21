import request from '@/utils/request'

// 获取用户收藏列表
export const getFavorites = (params) => {
  return request.get('/favorites', { params })
}

// 检查是否已收藏
export const checkFavorite = (bookId) => {
  return request.get(`/favorites/check/${bookId}`)
}

// 添加收藏
export const addFavorite = (bookId) => {
  return request.post('/favorites', { bookId })
}

// 取消收藏
export const removeFavorite = (bookId) => {
  return request.delete(`/favorites/${bookId}`)
}

// 获取图书被收藏次数
export const getFavoriteCount = (bookId) => {
  return request.get(`/favorites/count/${bookId}`)
}
