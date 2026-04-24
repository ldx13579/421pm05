import request from '@/utils/request'

// 获取图书的评论列表
export const getBookComments = (bookId, params) => {
  return request.get(`/comments/book/${bookId}`, { params })
}

// 获取用户的评论列表
export const getUserComments = () => {
  return request.get('/comments/user')
}

// 创建评论
export const createComment = (data) => {
  return request.post('/comments', data)
}

// 更新评论
export const updateComment = (id, content) => {
  return request.put(`/comments/${id}`, { content })
}

// 删除评论
export const deleteComment = (id) => {
  return request.delete(`/comments/${id}`)
}

// 管理员获取所有评论
export const getAllComments = (params) => {
  return request.get('/comments', { params })
}

// 管理员切换评论可见性
export const toggleCommentVisibility = (id, isVisible) => {
  return request.put(`/comments/${id}/visibility`, { isVisible })
}
