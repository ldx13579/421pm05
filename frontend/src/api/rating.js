import request from '@/utils/request'

// 获取图书的评分列表
export const getBookRatings = (bookId, params) => {
  return request.get(`/ratings/book/${bookId}`, { params })
}

// 获取用户对某本书的评分
export const getUserRating = (bookId) => {
  return request.get(`/ratings/book/${bookId}/user`)
}

// 获取用户的所有评分
export const getUserRatings = () => {
  return request.get('/ratings/user')
}

// 添加或更新评分
export const upsertRating = (bookId, rating) => {
  return request.post('/ratings', { bookId, rating })
}

// 删除评分
export const deleteRating = (bookId) => {
  return request.delete(`/ratings/${bookId}`)
}
