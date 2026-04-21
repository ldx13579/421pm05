import request from '@/utils/request'

// 获取用户的推荐图书
export const getRecommendations = (limit = 10) => {
  return request.get('/recommendations', { params: { limit } })
}

// 刷新推荐
export const refreshRecommendations = (limit = 10) => {
  return request.post('/recommendations/refresh', {}, { params: { limit } })
}

// 获取推荐统计（管理员）
export const getRecommendationStats = () => {
  return request.get('/recommendations/stats')
}
