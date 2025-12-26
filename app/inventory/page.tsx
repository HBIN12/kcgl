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
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editData, setEditData] = useState<{ outbound_quantity: number; notes: string }>({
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

  const fetchItems = async (managerId: string) => {
    setLoading(true)
    try {
      const response = await fetch(`/api/items?manager_id=${managerId}`)
      const data = await response.json()
      if (response.ok) {
        setItems(data.items)
      }
    } catch (error) {
      console.error('Failed to fetch items:', error)
    } finally {
      setLoading(false)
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

    try {
      const response = await fetch(`/api/items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editData),
      })

      const data = await response.json()

      if (response.ok) {
        setMessage({ type: 'success', text: '更新成功！' })
        setEditingId(null)
        if (user) {
          fetchItems(user.id)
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
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <h1 className="text-xl font-semibold text-gray-800">库存管理</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">欢迎，{user.name}</span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
              >
                退出登录
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {message && (
          <div
            className={`mb-4 p-4 rounded-lg ${
              message.type === 'success'
                ? 'bg-green-50 border border-green-200 text-green-700'
                : 'bg-red-50 border border-red-200 text-red-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-800">物品列表</h2>
          </div>

          {loading && items.length === 0 ? (
            <div className="p-8 text-center text-gray-500">加载中...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-gray-500">暂无物品</div>
          ) : (
            <div className="overflow-x-auto">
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
                            onChange={(e) =>
                              setEditData({
                                ...editData,
                                outbound_quantity: parseInt(e.target.value) || 0,
                              })
                            }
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
          )}
        </div>
      </main>
    </div>
  )
}

