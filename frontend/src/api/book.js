import request from '@/utils/request'

// 获取图书列表
export const getBookList = (params) => {
  return request.get('/books', { params })
}

// 获取图书详情
export const getBookById = (id) => {
  return request.get(`/books/${id}`)
}

// 获取热门图书
export const getPopularBooks = (limit = 10) => {
  return request.get('/books/popular', { params: { limit } })
}

// 获取最新图书
export const getLatestBooks = (limit = 10) => {
  return request.get('/books/latest', { params: { limit } })
}

// 创建图书（管理员）
export const createBook = (data) => {
  return request.post('/books', data)
}

// 更新图书（管理员）
export const updateBook = (id, data) => {
  return request.put(`/books/${id}`, data)
}

// 删除图书（管理员）
export const deleteBook = (id) => {
  return request.delete(`/books/${id}`)
}
