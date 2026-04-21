import request from '@/utils/request'

// 管理员登录
export const adminLogin = (data) => {
  return request.post('/admins/login', data)
}

// 获取管理员信息
export const getAdminInfo = () => {
  return request.get('/admins/profile')
}

// 修改管理员密码
export const changeAdminPassword = (data) => {
  return request.put('/admins/password', data)
}
