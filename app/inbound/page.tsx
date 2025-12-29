'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface User {
  id: string
  name: string
  role: string
}

interface InventoryAdmin {
  id: string
  name: string
}

interface Item {
  id: string
  name: string
  quantity: number
  price: number
  outbound_quantity: number
  remaining_quantity: number
  manager_id?: string
  manager_name?: string
  notes?: string
  created_at: string
}

export default function InboundPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [admins, setAdmins] = useState<InventoryAdmin[]>([])
  const [activeTab, setActiveTab] = useState<'input' | 'view'>('input')
  const [items, setItems] = useState<Item[]>([])
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 6,
    total: 0,
    totalPages: 0,
  })
  const [formData, setFormData] = useState({
    name: '',
    quantity: '',
    price: '',
    manager_id: '',
  })
  const [loading, setLoading] = useState(false)
  const [itemsLoading, setItemsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<{ show: boolean; itemId: string | null; itemName: string }>({
    show: false,
    itemId: null,
    itemName: '',
  })
  const [deleting, setDeleting] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editData, setEditData] = useState<{
    name: string
    quantity: number | string
    price: number | string
    manager_id: string
  }>({
    name: '',
    quantity: '',
    price: '',
    manager_id: '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const userStr = localStorage.getItem('user')
    if (!userStr) {
      router.push('/')
      return
    }

    const userData = JSON.parse(userStr)
    if (userData.role !== 'inbound_admin') {
      router.push('/')
      return
    }

    setUser(userData)
    fetchAdmins()
  }, [router])

  const fetchAdmins = async () => {
    try {
      const response = await fetch('/api/inventory-admins')
      const data = await response.json()
      if (response.ok) {
        console.log('Fetched admins:', data.admins)
        setAdmins(data.admins || [])
      } else {
        console.error('Failed to fetch admins:', data.error)
        setMessage({ type: 'error', text: data.error || '获取库存管理员列表失败' })
      }
    } catch (error) {
      console.error('Failed to fetch admins:', error)
      setMessage({ type: 'error', text: '获取库存管理员列表失败' })
    }
  }

  const fetchAllItems = async (page: number = 1, pageSize: number = 6) => {
    setItemsLoading(true)
    try {
      const response = await fetch(`/api/items?page=${page}&page_size=${pageSize}`)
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
      setItemsLoading(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'view') {
      fetchAllItems(1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab])

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      fetchAllItems(newPage, pagination.pageSize)
    }
  }

  const handleExportExcel = async () => {
    try {
      const response = await fetch('/api/items/export')
      if (!response.ok) {
        const data = await response.json()
        setMessage({ type: 'error', text: data.error || '导出失败' })
        return
      }

      // 生成中文文件名（前端处理，避免HTTP头编码问题）
      const dateStr = new Date().toISOString().split('T')[0]
      const fileName = `库存物品列表汇总_${dateStr}.xlsx`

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    try {
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          quantity: parseInt(formData.quantity),
          price: parseFloat(formData.price),
          manager_id: formData.manager_id,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setMessage({ type: 'success', text: '物品录入成功！' })
        setFormData({
          name: '',
          quantity: '',
          price: '',
          manager_id: '',
        })
        // 如果当前在查看页面，刷新列表
        if (activeTab === 'view') {
          fetchAllItems(pagination.page || 1, pagination.pageSize || 6)
        }
      } else {
        setMessage({ type: 'error', text: data.error || '录入失败' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: '网络错误，请稍后重试' })
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteClick = (item: Item) => {
    setDeleteConfirm({
      show: true,
      itemId: item.id,
      itemName: item.name,
    })
  }

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.itemId) return

    setDeleting(true)
    setMessage(null)

    try {
      const response = await fetch(`/api/items/${deleteConfirm.itemId}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (response.ok) {
        setMessage({ type: 'success', text: '删除成功！' })
        setDeleteConfirm({ show: false, itemId: null, itemName: '' })
        fetchAllItems(pagination.page || 1, pagination.pageSize || 6)
      } else {
        setMessage({ type: 'error', text: data.error || '删除失败' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: '网络错误，请稍后重试' })
    } finally {
      setDeleting(false)
    }
  }

  const handleDeleteCancel = () => {
    setDeleteConfirm({ show: false, itemId: null, itemName: '' })
  }

  const handleEditClick = (item: Item) => {
    setEditingId(item.id)
    setEditData({
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      manager_id: item.manager_id || '',
    })
  }

  const handleEditCancel = () => {
    setEditingId(null)
    setEditData({
      name: '',
      quantity: '',
      price: '',
      manager_id: '',
    })
  }

  const handleEditSave = async (itemId: string) => {
    setSaving(true)
    setMessage(null)

    // 验证数据
    if (!editData.name || !editData.name.trim()) {
      setMessage({ type: 'error', text: '物品名称不能为空' })
      setSaving(false)
      return
    }

    const quantity = typeof editData.quantity === 'string' 
      ? (editData.quantity === '' ? 0 : parseFloat(editData.quantity))
      : editData.quantity

    const price = typeof editData.price === 'string'
      ? (editData.price === '' ? 0 : parseFloat(editData.price))
      : editData.price

    if (isNaN(quantity) || quantity < 0) {
      setMessage({ type: 'error', text: '物品数量必须是有效的非负数' })
      setSaving(false)
      return
    }

    if (isNaN(price) || price < 0) {
      setMessage({ type: 'error', text: '物品单价必须是有效的非负数' })
      setSaving(false)
      return
    }

    if (!editData.manager_id) {
      setMessage({ type: 'error', text: '请选择管理者' })
      setSaving(false)
      return
    }

    try {
      const response = await fetch(`/api/items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editData.name.trim(),
          quantity,
          price,
          manager_id: editData.manager_id,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setMessage({ type: 'success', text: '更新成功！' })
        setEditingId(null)
        fetchAllItems(pagination.page || 1, pagination.pageSize || 6)
      } else {
        setMessage({ type: 'error', text: data.error || '更新失败' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: '网络错误，请稍后重试' })
    } finally {
      setSaving(false)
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
            <h1 className="text-lg sm:text-xl font-semibold text-gray-800">入库管理</h1>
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
        {/* 选项卡 */}
        <div className="bg-white rounded-lg shadow mb-4 sm:mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              <button
                onClick={() => setActiveTab('input')}
                className={`flex-1 py-3 sm:py-4 px-3 sm:px-6 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'input'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                录入物品
              </button>
              <button
                onClick={() => setActiveTab('view')}
                className={`flex-1 py-3 sm:py-4 px-3 sm:px-6 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'view'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                查看库存
              </button>
            </nav>
          </div>
        </div>

        {/* 录入物品表单 */}
        {activeTab === 'input' && (
          <div className="bg-white rounded-lg shadow p-4 sm:p-6">
            <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-800">录入物品</h2>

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

          <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                物品名称 <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-4 py-3 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="请输入物品名称"
              />
            </div>

            <div>
              <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-2">
                物品数量 <span className="text-red-500">*</span>
              </label>
              <input
                id="quantity"
                type="number"
                min="0"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                required
                className="w-full px-4 py-3 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="请输入物品数量"
              />
            </div>

            <div>
              <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-2">
                物品单价 <span className="text-red-500">*</span>
              </label>
              <input
                id="price"
                type="number"
                min="0"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
                className="w-full px-4 py-3 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="请输入物品单价"
              />
            </div>

            <div>
              <label htmlFor="manager_id" className="block text-sm font-medium text-gray-700 mb-2">
                管理者 <span className="text-red-500">*</span>
              </label>
              <select
                id="manager_id"
                value={formData.manager_id}
                onChange={(e) => setFormData({ ...formData, manager_id: e.target.value })}
                required
                className="w-full px-4 py-3 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">请选择库存管理员</option>
                {admins.map((admin) => (
                  <option key={admin.id} value={admin.id}>
                    {admin.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 px-4 text-base rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? '提交中...' : '提交'}
            </button>
          </form>
          </div>
        )}

        {/* 查看库存列表 */}
        {activeTab === 'view' && (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800">所有库存信息</h2>
              <button
                onClick={handleExportExcel}
                disabled={itemsLoading || items.length === 0}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                导出Excel
              </button>
            </div>

            {itemsLoading ? (
              <div className="p-8 text-center text-gray-500">加载中...</div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center text-gray-500">暂无物品</div>
            ) : (
              <>
                {/* 移动端卡片布局 */}
                <div className="block md:hidden divide-y divide-gray-200">
                  {items.map((item) => (
                    <div key={item.id} className="p-4">
                      <div className="flex justify-between items-start mb-3 gap-2">
                        {editingId === item.id ? (
                          <input
                            type="text"
                            value={editData.name}
                            onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                            className="flex-1 min-w-0 px-3 py-2 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="物品名称"
                          />
                        ) : (
                          <h3 className="text-base font-semibold text-gray-900 flex-1 min-w-0 pr-2">{item.name}</h3>
                        )}
                        <div className="flex gap-2 flex-shrink-0">
                          {editingId === item.id ? (
                            <>
                              <button
                                onClick={() => handleEditSave(item.id)}
                                disabled={saving}
                                className="text-blue-600 hover:text-blue-900 text-sm whitespace-nowrap disabled:opacity-50"
                              >
                                保存
                              </button>
                              <button
                                onClick={handleEditCancel}
                                className="text-gray-600 hover:text-gray-900 text-sm whitespace-nowrap"
                              >
                                取消
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => handleEditClick(item)}
                                className="text-blue-600 hover:text-blue-900 text-sm whitespace-nowrap"
                              >
                                编辑
                              </button>
                              <button
                                onClick={() => handleDeleteClick(item)}
                                className="text-red-600 hover:text-red-900 text-sm whitespace-nowrap"
                              >
                                删除
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-500">数量:</span>
                          {editingId === item.id ? (
                            <input
                              type="number"
                              min="0"
                              value={editData.quantity}
                              onChange={(e) => {
                                const value = e.target.value
                                setEditData({
                                  ...editData,
                                  quantity: value === '' ? '' : (parseFloat(value) || 0),
                                })
                              }}
                              className="w-24 px-2 py-1.5 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                          ) : (
                            <span className="text-gray-900 font-medium">{item.quantity}</span>
                          )}
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-500">单价:</span>
                          {editingId === item.id ? (
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={editData.price}
                              onChange={(e) => {
                                const value = e.target.value
                                setEditData({
                                  ...editData,
                                  price: value === '' ? '' : (parseFloat(value) || 0),
                                })
                              }}
                              className="w-24 px-2 py-1.5 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                          ) : (
                            <span className="text-gray-900">¥{item.price.toFixed(2)}</span>
                          )}
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">出库:</span>
                          <span className="text-gray-900">{item.outbound_quantity}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">剩余:</span>
                          <span className="text-gray-900 font-medium">{item.remaining_quantity}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-500">管理者:</span>
                          {editingId === item.id ? (
                            <select
                              value={editData.manager_id}
                              onChange={(e) => setEditData({ ...editData, manager_id: e.target.value })}
                              className="px-2 py-1.5 text-base border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="">请选择</option>
                              {admins.map((admin) => (
                                <option key={admin.id} value={admin.id}>
                                  {admin.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-gray-900">{item.manager_name || '-'}</span>
                          )}
                        </div>
                        {item.notes && (
                          <div className="pt-2 border-t border-gray-100">
                            <span className="text-gray-500">备注:</span>
                            <span className="text-gray-900 ml-2">{item.notes}</span>
                          </div>
                        )}
                        <div className="pt-2 border-t border-gray-100">
                          <span className="text-gray-500 text-xs">
                            {new Date(item.created_at).toLocaleString('zh-CN')}
                          </span>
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
                          管理者
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          备注
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          录入时间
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
                            {editingId === item.id ? (
                              <input
                                type="text"
                                value={editData.name}
                                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                                className="px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 w-full"
                              />
                            ) : (
                              item.name
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {editingId === item.id ? (
                              <input
                                type="number"
                                min="0"
                                value={editData.quantity}
                                onChange={(e) => {
                                  const value = e.target.value
                                  setEditData({
                                    ...editData,
                                    quantity: value === '' ? '' : (parseFloat(value) || 0),
                                  })
                                }}
                                className="w-20 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                              />
                            ) : (
                              item.quantity
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {editingId === item.id ? (
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={editData.price}
                                onChange={(e) => {
                                  const value = e.target.value
                                  setEditData({
                                    ...editData,
                                    price: value === '' ? '' : (parseFloat(value) || 0),
                                  })
                                }}
                                className="w-24 px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                              />
                            ) : (
                              `¥${item.price.toFixed(2)}`
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {item.outbound_quantity}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {item.remaining_quantity}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {editingId === item.id ? (
                              <select
                                value={editData.manager_id}
                                onChange={(e) => setEditData({ ...editData, manager_id: e.target.value })}
                                className="px-2 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                              >
                                <option value="">请选择</option>
                                {admins.map((admin) => (
                                  <option key={admin.id} value={admin.id}>
                                    {admin.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              item.manager_name || '-'
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                            {item.notes || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(item.created_at).toLocaleString('zh-CN')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            {editingId === item.id ? (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleEditSave(item.id)}
                                  disabled={saving}
                                  className="text-blue-600 hover:text-blue-900 disabled:opacity-50"
                                >
                                  保存
                                </button>
                                <button
                                  onClick={handleEditCancel}
                                  className="text-gray-600 hover:text-gray-900"
                                >
                                  取消
                                </button>
                              </div>
                            ) : (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleEditClick(item)}
                                  className="text-blue-600 hover:text-blue-900 transition-colors"
                                >
                                  编辑
                                </button>
                                <button
                                  onClick={() => handleDeleteClick(item)}
                                  className="text-red-600 hover:text-red-900 transition-colors"
                                >
                                  删除
                                </button>
                              </div>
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
        )}

        {/* 删除确认对话框 */}
        {deleteConfirm.show && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl p-5 sm:p-6 max-w-md w-full">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">确认删除</h3>
              <p className="text-sm sm:text-base text-gray-600 mb-6">
                确定要删除物品 <span className="font-medium text-gray-900">"{deleteConfirm.itemName}"</span> 吗？此操作无法撤销。
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={handleDeleteCancel}
                  disabled={deleting}
                  className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 disabled:opacity-50"
                >
                  取消
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  disabled={deleting}
                  className="px-4 py-2.5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                >
                  {deleting ? '删除中...' : '确认删除'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

