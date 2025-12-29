import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// 获取物品列表
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const managerId = searchParams.get('manager_id')
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('page_size') || '6')

    // 验证分页参数
    const validPage = page > 0 ? page : 1
    const validPageSize = pageSize > 0 && pageSize <= 100 ? pageSize : 6
    const offset = (validPage - 1) * validPageSize

    let query = supabaseAdmin
      .from('items')
      .select(`
        *,
        manager:users!items_manager_id_fkey(id, name)
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + validPageSize - 1)

    if (managerId) {
      query = query.eq('manager_id', managerId)
    }

    const { data, error, count } = await query

    if (error) {
      return NextResponse.json(
        { error: '获取物品列表失败' },
        { status: 500 }
      )
    }

    // 格式化数据
    const items = data?.map((item: any) => ({
      ...item,
      manager_name: item.manager?.name,
    })) || []

    const totalPages = count ? Math.ceil(count / validPageSize) : 0

    return NextResponse.json({ 
      items,
      pagination: {
        page: validPage,
        pageSize: validPageSize,
        total: count || 0,
        totalPages,
      }
    })
  } catch (error) {
    console.error('Get items error:', error)
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    )
  }
}

// 创建物品（入库管理员）
export async function POST(request: NextRequest) {
  try {
    const { name, quantity, price, manager_id } = await request.json()

    if (!name || quantity === undefined || price === undefined || !manager_id) {
      return NextResponse.json(
        { error: '请填写所有必填字段' },
        { status: 400 }
      )
    }

    if (quantity < 0 || price < 0) {
      return NextResponse.json(
        { error: '数量和单价不能为负数' },
        { status: 400 }
      )
    }

    const { data, error } = await supabaseAdmin
      .from('items')
      .insert({
        name,
        quantity,
        price,
        manager_id,
        outbound_quantity: 0,
        remaining_quantity: quantity,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json(
        { error: '创建物品失败: ' + error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ item: data })
  } catch (error) {
    console.error('Create item error:', error)
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    )
  }
}

