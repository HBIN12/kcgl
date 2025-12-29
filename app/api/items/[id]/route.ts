import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// 更新物品
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const itemId = params.id

    // 先获取当前物品信息
    const { data: currentItem, error: fetchError } = await supabaseAdmin
      .from('items')
      .select('quantity, outbound_quantity')
      .eq('id', itemId)
      .single()

    if (fetchError || !currentItem) {
      return NextResponse.json(
        { error: '物品不存在' },
        { status: 404 }
      )
    }

    const updateData: any = {}

    // 更新基本信息（入库管理员可编辑）
    if (body.name !== undefined) {
      if (!body.name || body.name.trim() === '') {
        return NextResponse.json(
          { error: '物品名称不能为空' },
          { status: 400 }
        )
      }
      updateData.name = body.name.trim()
    }

    if (body.quantity !== undefined) {
      if (body.quantity < 0) {
        return NextResponse.json(
          { error: '物品数量不能为负数' },
          { status: 400 }
        )
      }
      updateData.quantity = body.quantity
      // 如果更新了数量，需要检查出库数量是否超过新数量
      const outboundQty = body.outbound_quantity !== undefined ? body.outbound_quantity : currentItem.outbound_quantity
      if (outboundQty > body.quantity) {
        return NextResponse.json(
          { error: '出库数量不能大于物品数量' },
          { status: 400 }
        )
      }
    }

    if (body.price !== undefined) {
      if (body.price < 0) {
        return NextResponse.json(
          { error: '物品单价不能为负数' },
          { status: 400 }
        )
      }
      updateData.price = body.price
    }

    if (body.manager_id !== undefined) {
      if (!body.manager_id) {
        return NextResponse.json(
          { error: '管理者不能为空' },
          { status: 400 }
        )
      }
      updateData.manager_id = body.manager_id
    }

    // 更新出库数量和备注（库存管理员可编辑）
    if (body.outbound_quantity !== undefined) {
      if (body.outbound_quantity < 0) {
        return NextResponse.json(
          { error: '出库数量不能为负数' },
          { status: 400 }
        )
      }
      const quantity = body.quantity !== undefined ? body.quantity : currentItem.quantity
      if (body.outbound_quantity > quantity) {
        return NextResponse.json(
          { error: '出库数量不能大于物品数量' },
          { status: 400 }
        )
      }
      updateData.outbound_quantity = body.outbound_quantity
    }

    if (body.notes !== undefined) {
      updateData.notes = body.notes
    }

    // 如果没有要更新的数据
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: '没有要更新的数据' },
        { status: 400 }
      )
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

