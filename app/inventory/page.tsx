'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface User {
  id: string
  name: string
  role: string
}

interface Item {
  id: string
  name: string
  quantity: number
  price: number
  outbound_quantity: number
  remaining_quantity: number
  manager_name?: string
  notes?: string
  created_at: string
}

export default function InventoryPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 6,
    total: 0,
    totalPages: 0,
  })
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editData, setEditData] = useState<{ outbound_quantity: number | string; notes: string }>({
    outbound_quantity: 0,
    notes: '',
  })
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    const userStr = localStorage.getItem('user')
    if (!userStr) {
      router.push('/')
      return
    }

    const userData = JSON.parse(userStr)
    if (userData.role !== 'inventory_admin') {
      router.push('/')
      return
    }

    setUser(userData)
    fetchItems(userData.id)
  }, [router])

  const fetchItems = async (managerId: string, page: number = 1, pageSize: number = 6) => {
    setLoading(true)
    try {
      const response = await fetch(`/api/items?manager_id=${managerId}&page=${page}&page_size=${pageSize}`)
      const data = await response.json()
      if (response.ok) {
        setItems(data.items)
        if (data.pagination) {
          setPagination(data.pagination)
        }
      }
    } catch (error) {
      console.error('Failed to fetch items:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePageChange = (newPage: number) => {
    if (user && newPage >= 1 && newPage <= pagination.totalPages) {
      fetchItems(user.id, newPage, pagination.pageSize || 6)
    }
  }

  const handleExportExcel = async () => {
    if (!user) return

    try {
      const response = await fetch(`/api/items/export?manager_id=${user.id}`)
      if (!response.ok) {
        const data = await response.json()
        setMessage({ type: 'error', text: data.error || '导出失败' })
        return
      }

      // 生成中文文件名（前端处理，避免HTTP头编码问题）
      const dateStr = new Date().toISOString().split('T')[0]
      const managerName = user?.name || '未知管理者'
      const fileName = `${managerName}-库存物品列表_${dateStr}.xlsx`

      // 下载文件
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      setMessage({ type: 'success', text: '导出成功！' })
    } catch (error) {
      console.error('Export error:', error)
      setMessage({ type: 'error', text: '导出失败，请稍后重试' })
    }
  }

  const handleEdit = (item: Item) => {
    setEditingId(item.id)
    setEditData({
      outbound_quantity: item.outbound_quantity,
      notes: item.notes || '',
    })
  }

  const handleCancel = () => {
    setEditingId(null)
    setEditData({ outbound_quantity: 0, notes: '' })
  }

  const handleSave = async (itemId: string) => {
    setLoading(true)
    setMessage(null)

    // 将 outbound_quantity 转换为数字
    const outboundQuantity = typeof editData.outbound_quantity === 'string' 
      ? (editData.outbound_quantity === '' ? 0 : parseInt(editData.outbound_quantity) || 0)
      : editData.outbound_quantity

    try {
      const response = await fetch(`/api/items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editData,
          outbound_quantity: outboundQuantity,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setMessage({ type: 'success', text: '更新成功！' })
        setEditingId(null)
        if (user) {
          fetchItems(user.id, pagination.page || 1, pagination.pageSize || 6)
        }
      } else {
        setMessage({ type: 'error', text: data.error || '更新失败' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: '网络错误，请稍后重试' })
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('user')
    router.push('/')
  }

  if (!user) {
    return <div className="min-h-screen flex items-center justify-center">加载中...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex justify-between h-14 sm:h-16 items-center">
            <h1 className="text-lg sm:text-xl font-semibold text-gray-800">库存管理</h1>
            <div className="flex items-center gap-2 sm:gap-4">
              <span className="text-xs sm:text-sm text-gray-600 hidden sm:inline">欢迎，{user.name}</span>
              <span className="text-xs sm:text-sm text-gray-600 sm:hidden">{user.name}</span>
              <button
                onClick={handleLogout}
                className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm text-gray-600 hover:text-gray-800 whitespace-nowrap"
              >
                退出
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 lg:py-8">
        {message && (
          <div
            className={`mb-4 p-3 sm:p-4 rounded-lg text-sm ${
              message.type === 'success'
                ? 'bg-green-50 border border-green-200 text-green-700'
                : 'bg-red-50 border border-red-200 text-red-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800">物品列表</h2>
            <button
              onClick={handleExportExcel}
              disabled={loading || items.length === 0}
              className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              导出Excel
            </button>
          </div>

          {loading && items.length === 0 ? (
            <div className="p-8 text-center text-gray-500">加载中...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-gray-500">暂无物品</div>
          ) : (
            <>
              {/* 移动端卡片布局 */}
              <div className="block md:hidden divide-y divide-gray-200">
                {items.map((item) => (
                  <div key={item.id} className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-base font-semibold text-gray-900">{item.name}</h3>
                      {editingId === item.id ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSave(item.id)}
                            disabled={loading}
                            className="text-blue-600 hover:text-blue-900 disabled:opacity-50 text-sm"
                          >
                            保存
                          </button>
                          <button
                            onClick={handleCancel}
                            className="text-gray-600 hover:text-gray-900 text-sm"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleEdit(item)}
                          className="text-blue-600 hover:text-blue-900 text-sm whitespace-nowrap"
                        >
                          编辑
                        </button>
                      )}
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-500">数量:</span>
                        <span className="text-gray-900 font-medium">{item.quantity}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">单价:</span>
                        <span className="text-gray-900">¥{item.price.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-500">出库:</span>
                        {editingId === item.id ? (
                          <input
                            type="number"
                            min="0"
                            max={item.quantity}
                            value={editData.outbound_quantity}
                            onChange={(e) => {
                              const value = e.target.value
                              setEditData({
                                ...editData,
                                outbound_quantity: value === '' ? '' : (parseInt(value) || 0),
                              })
                            }}
                            className="w-24 px-2 py-1.5 text-base border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                          />
                        ) : (
                          <span className="text-gray-900">{item.outbound_quantity}</span>
                        )}
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">剩余:</span>
                        <span className="text-gray-900 font-medium">{item.remaining_quantity}</span>
                      </div>
                      <div className="pt-2 border-t border-gray-100">
                        <span className="text-gray-500">备注:</span>
                        {editingId === item.id ? (
                          <input
                            type="text"
                            value={editData.notes}
                            onChange={(e) =>
                              setEditData({ ...editData, notes: e.target.value })
                            }
                            className="w-full mt-1 px-2 py-1.5 text-base border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                            placeholder="请输入备注"
                          />
                        ) : (
                          <span className="text-gray-900 ml-2">{item.notes || '-'}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* 桌面端表格布局 */}
              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        物品名称
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        物品数量
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        物品单价
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        出库数量
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        剩余数量
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        备注
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        操作
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {items.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {item.name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {item.quantity}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          ¥{item.price.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {editingId === item.id ? (
                          <input
                            type="number"
                            min="0"
                            max={item.quantity}
                            value={editData.outbound_quantity}
                            onChange={(e) => {
                              const value = e.target.value
                              setEditData({
                                ...editData,
                                outbound_quantity: value === '' ? '' : (parseInt(value) || 0),
                              })
                            }}
                            className="w-24 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                          />
                        ) : (
                          item.outbound_quantity
                        )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {item.remaining_quantity}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {editingId === item.id ? (
                            <input
                              type="text"
                              value={editData.notes}
                              onChange={(e) =>
                                setEditData({ ...editData, notes: e.target.value })
                              }
                              className="w-full px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                              placeholder="请输入备注"
                            />
                          ) : (
                            item.notes || '-'
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          {editingId === item.id ? (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSave(item.id)}
                                disabled={loading}
                                className="text-blue-600 hover:text-blue-900 disabled:opacity-50"
                              >
                                保存
                              </button>
                              <button
                                onClick={handleCancel}
                                className="text-gray-600 hover:text-gray-900"
                              >
                                取消
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleEdit(item)}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              编辑
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* 分页控件 */}
          {items.length > 0 && pagination.totalPages > 1 && (
            <div className="px-4 sm:px-6 py-4 border-t border-gray-200">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-sm text-gray-700">
                  显示第 {(pagination.page - 1) * pagination.pageSize + 1} - {Math.min(pagination.page * pagination.pageSize, pagination.total)} 条，共 {pagination.total} 条
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                    className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    上一页
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                      let pageNum: number
                      if (pagination.totalPages <= 5) {
                        pageNum = i + 1
                      } else if (pagination.page <= 3) {
                        pageNum = i + 1
                      } else if (pagination.page >= pagination.totalPages - 2) {
                        pageNum = pagination.totalPages - 4 + i
                      } else {
                        pageNum = pagination.page - 2 + i
                      }
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`px-3 py-2 text-sm font-medium rounded-lg ${
                            pagination.page === pageNum
                              ? 'bg-blue-600 text-white'
                              : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      )
                    })}
                  </div>
                  <button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page >= pagination.totalPages}
                    className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    下一页
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

