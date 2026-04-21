<template>
  <div class="user-manage">
    <div class="page-header">
      <h2>用户管理</h2>
    </div>

    <!-- 搜索 -->
    <el-card class="filter-card">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="用户名或昵称" clearable @keyup.enter="loadUsers" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadUsers" :icon="Search">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 用户列表 -->
    <el-card>
      <el-table :data="users" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="avatar" label="头像" width="80">
          <template #default="{ row }">
            <el-avatar :size="40">
              {{ row.nickname?.[0] || row.username?.[0] }}
            </el-avatar>
          </template>
        </el-table-column>
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="nickname" label="昵称" width="120">
          <template #default="{ row }">
            {{ row.nickname || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="email" label="邮箱" width="180" />
        <el-table-column prop="role" label="角色" width="100">
          <template #default="{ row }">
            <el-tag :type="row.role === 'admin' ? 'danger' : 'info'">
              {{ row.role === 'admin' ? '管理员' : '普通用户' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="注册时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-dropdown @command="(cmd) => handleCommand(cmd, row)">
              <el-button type="primary" link size="small">
                操作
                <el-icon class="el-icon--right"><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    :disabled="row.role === 'admin'"
                    :command="row.role === 'admin' ? '' : 'promote'"
                  >
                    提升为管理员
                  </el-dropdown-item>
                  <el-dropdown-item
                    :disabled="row.role !== 'admin'"
                    :command="row.role !== 'admin' ? '' : 'demote'"
                  >
                    取消管理员
                  </el-dropdown-item>
                  <el-dropdown-item divided command="delete" class="danger">删除用户</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.limit"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="loadUsers"
          @current-change="loadUsers"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, ArrowDown } from '@element-plus/icons-vue'
import { getUserList, deleteUser, updateUserRole } from '@/api/user'

const loading = ref(false)
const users = ref([])

const searchForm = reactive({
  keyword: ''
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString('zh-CN')
}

const loadUsers = async () => {
  loading.value = true
  try {
    const res = await getUserList({
      page: pagination.page,
      limit: pagination.limit
    })
    users.value = res.users
    pagination.total = res.pagination.total
  } catch (error) {
    console.error('加载用户列表失败:', error)
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchForm.keyword = ''
  pagination.page = 1
  loadUsers()
}

const handleCommand = async (command, row) => {
  switch (command) {
    case 'promote':
      try {
        await ElMessageBox.confirm(`确定要将用户 ${row.username} 提升为管理员吗？`, '提示', {
          type: 'warning'
        })
        await updateUserRole(row.id, 'admin')
        ElMessage.success('已提升为管理员')
        loadUsers()
      } catch (error) {
        if (error !== 'cancel') {
          console.error('提升管理员失败:', error)
        }
      }
      break

    case 'demote':
      try {
        await ElMessageBox.confirm(`确定要取消用户 ${row.username} 的管理员权限吗？`, '提示', {
          type: 'warning'
        })
        await updateUserRole(row.id, 'user')
        ElMessage.success('已取消管理员权限')
        loadUsers()
      } catch (error) {
        if (error !== 'cancel') {
          console.error('取消管理员失败:', error)
        }
      }
      break

    case 'delete':
      try {
        await ElMessageBox.confirm(`确定要删除用户 ${row.username} 吗？此操作不可恢复。`, '提示', {
          type: 'warning'
        })
        await deleteUser(row.id)
        ElMessage.success('删除成功')
        loadUsers()
      } catch (error) {
        if (error !== 'cancel') {
          console.error('删除用户失败:', error)
        }
      }
      break
  }
}

onMounted(() => {
  loadUsers()
})
</script>

<style scoped>
.user-manage {
  min-height: 100%;
}

.page-header {
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0;
  font-size: 20px;
  color: #303133;
}

.filter-card {
  margin-bottom: 20px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.danger {
  color: #f56c6c;
}
</style>
