import request from '@/utils/request'

// 用户登录
export const login = (data) => {
  return request.post('/users/login', data)
}

// 用户注册
export const register = (data) => {
  return request.post('/users/register', data)
}

// 获取当前用户信息
export const getCurrentUser = () => {
  return request.get('/users/profile')
}

// 更新用户信息
export const updateProfile = (data) => {
  return request.put('/users/profile', data)
}

// 修改密码
export const changePassword = (data) => {
  return request.put('/users/password', data)
}

// 获取用户列表（管理员）
export const getUserList = (params) => {
  return request.get('/users', { params })
}

// 获取用户详情（管理员）
export const getUserById = (id) => {
  return request.get(`/users/${id}`)
}

// 删除用户（管理员）
export const deleteUser = (id) => {
  return request.delete(`/users/${id}`)
}

// 更新用户角色（管理员）
export const updateUserRole = (id, role) => {
  return request.put(`/users/${id}/role`, { role })
}
