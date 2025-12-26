import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// 更新物品（主要是出库数量）
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { outbound_quantity, notes } = await request.json()
    const itemId = params.id

    if (outbound_quantity === undefined) {
      return NextResponse.json(
        { error: '出库数量不能为空' },
        { status: 400 }
      )
    }

    if (outbound_quantity < 0) {
      return NextResponse.json(
        { error: '出库数量不能为负数' },
        { status: 400 }
      )
    }

    // 先获取当前物品信息
    const { data: currentItem, error: fetchError } = await supabaseAdmin
      .from('items')
      .select('quantity')
      .eq('id', itemId)
      .single()

    if (fetchError || !currentItem) {
      return NextResponse.json(
        { error: '物品不存在' },
        { status: 404 }
      )
    }

    if (outbound_quantity > currentItem.quantity) {
      return NextResponse.json(
        { error: '出库数量不能大于物品数量' },
        { status: 400 }
      )
    }

    const updateData: any = { outbound_quantity }
    if (notes !== undefined) {
      updateData.notes = notes
    }

    const { data, error } = await supabaseAdmin
      .from('items')
      .update(updateData)
      .eq('id', itemId)
      .select()
      .single()

    if (error) {
      return NextResponse.json(
        { error: '更新物品失败: ' + error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ item: data })
  } catch (error) {
    console.error('Update item error:', error)
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    )
  }
}

// 删除物品（入库管理员）
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const itemId = params.id

    // 检查物品是否存在
    const { data: item, error: fetchError } = await supabaseAdmin
      .from('items')
      .select('id')
      .eq('id', itemId)
      .single()

    if (fetchError || !item) {
      return NextResponse.json(
        { error: '物品不存在' },
        { status: 404 }
      )
    }

    // 删除物品
    const { error } = await supabaseAdmin
      .from('items')
      .delete()
      .eq('id', itemId)

    if (error) {
      return NextResponse.json(
        { error: '删除物品失败: ' + error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: '删除成功' })
  } catch (error) {
    console.error('Delete item error:', error)
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    )
  }
}

