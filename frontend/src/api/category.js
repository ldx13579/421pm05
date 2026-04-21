import request from '@/utils/request'

// 获取所有分类
export const getCategoryList = () => {
  return request.get('/categories')
}

// 获取分类详情
export const getCategoryById = (id) => {
  return request.get(`/categories/${id}`)
}

// 创建分类（管理员）
export const createCategory = (data) => {
  return request.post('/categories', data)
}

// 更新分类（管理员）
export const updateCategory = (id, data) => {
  return request.put(`/categories/${id}`, data)
}

// 删除分类（管理员）
export const deleteCategory = (id) => {
  return request.delete(`/categories/${id}`)
}
