import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  try {
    // 使用服务端客户端查询，绕过 RLS 限制
    // 查询所有库存管理员，确保获取所有数据
    const { data, error, count } = await supabaseAdmin
      .from('users')
      .select('id, name', { count: 'exact' })
      .eq('role', 'inventory_admin')
      .order('name', { ascending: true })

    if (error) {
      console.error('Supabase error:', error)
      console.error('Error details:', JSON.stringify(error, null, 2))
      return NextResponse.json(
        { error: '获取库存管理员列表失败: ' + error.message },
        { status: 500 }
      )
    }

    // 确保返回所有数据
    const admins = data || []
    console.log(`Total count: ${count}, Found ${admins.length} inventory admins`)
    console.log('Admin names:', admins.map(a => a.name))
    console.log('Admin IDs:', admins.map(a => a.id))

    // 如果 count 和实际返回的数据不一致，记录警告
    if (count !== null && count !== admins.length) {
      console.warn(`Warning: Count (${count}) doesn't match returned data (${admins.length})`)
    }

    return NextResponse.json({ admins, count })
  } catch (error) {
    console.error('Get inventory admins error:', error)
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    )
  }
}

