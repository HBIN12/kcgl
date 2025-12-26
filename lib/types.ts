export type UserRole = 'inbound_admin' | 'inventory_admin'

export interface User {
  id: string
  name: string
  role: UserRole
  created_at: string
}

export interface Item {
  id: string
  name: string
  quantity: number
  price: number
  outbound_quantity: number
  remaining_quantity: number
  manager_id: string
  manager_name?: string
  notes?: string
  created_at: string
  updated_at: string
}

