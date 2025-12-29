import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import * as XLSX from 'xlsx'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const managerId = searchParams.get('manager_id')

    // 获取所有物品（不分页）
    let query = supabaseAdmin
      .from('items')
      .select(`
        *,
        manager:users!items_manager_id_fkey(id, name)
      `)
      .order('created_at', { ascending: false })

    if (managerId) {
      query = query.eq('manager_id', managerId)
    }

    const { data, error } = await query

    if (error) {
      return NextResponse.json(
        { error: '获取物品列表失败' },
        { status: 500 }
      )
    }

    // 格式化数据
    const items = data?.map((item: any) => ({
      物品名称: item.name,
      物品数量: item.quantity,
      物品单价: item.price,
      出库数量: item.outbound_quantity,
      剩余数量: item.remaining_quantity,
      管理者: item.manager?.name || '-',
      备注: item.notes || '-',
      录入时间: new Date(item.created_at).toLocaleString('zh-CN'),
    })) || []

    // 确定标题和文件名
    const dateStr = new Date().toISOString().split('T')[0]
    let title = '库存物品列表汇总'
    let sheetName = '库存物品列表汇总'
    // 使用ASCII文件名避免编码问题，前端会使用中文文件名
    let fileName = `inventory_summary_${dateStr}.xlsx`
    
    if (managerId) {
      // 如果有管理者ID，获取管理者姓名
      const firstItem = data?.[0]
      const managerName = firstItem?.manager?.name || '未知管理者'
      title = `${managerName}-库存物品列表`
      sheetName = `${managerName}-库存物品列表`
      // 使用ASCII文件名，将中文转换为拼音或使用manager_id
      const managerIdShort = managerId.substring(0, 8)
      fileName = `inventory_${managerIdShort}_${dateStr}.xlsx`
    }
    
    // 创建工作簿
    const workbook = XLSX.utils.book_new()
    
    // 准备数据：列标题行 + 数据行（去掉标题行）
    const columnHeaders = ['物品名称', '物品数量', '物品单价', '出库数量', '剩余数量', '管理者', '备注', '录入时间']
    const dataRows = items.map(item => [
      item['物品名称'],
      item['物品数量'],
      item['物品单价'],
      item['出库数量'],
      item['剩余数量'],
      item['管理者'],
      item['备注'],
      item['录入时间'],
    ])
    
    // 创建数据数组（不包含标题行）
    const allData = [
      columnHeaders, // 列标题行
      ...dataRows // 数据行
    ]
    
    // 创建工作表
    const worksheet = XLSX.utils.aoa_to_sheet(allData)
    
    // 设置列标题行样式（居中、加粗）
    for (let col = 0; col < 8; col++) {
      const cellRef = XLSX.utils.encode_cell({ r: 0, c: col })
      const cell = worksheet[cellRef]
      if (cell) {
        cell.s = {
          font: { bold: true, sz: 12 },
          alignment: { horizontal: 'center', vertical: 'center', wrapText: false }
        }
      }
    }
    
    // 设置列宽
    const colWidths = [
      { wch: 20 }, // 物品名称
      { wch: 12 }, // 物品数量
      { wch: 12 }, // 物品单价
      { wch: 12 }, // 出库数量
      { wch: 12 }, // 剩余数量
      { wch: 15 }, // 管理者
      { wch: 30 }, // 备注
      { wch: 20 }, // 录入时间
    ]
    worksheet['!cols'] = colWidths
    
    // 设置列标题行高度
    if (!worksheet['!rows']) {
      worksheet['!rows'] = []
    }
    worksheet['!rows'][0] = { hpt: 20 } // 列标题行高度
    
    // 将工作表添加到工作簿
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)
    
    // 生成Excel文件缓冲区
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    
    // 返回Excel文件
    return new NextResponse(excelBuffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    })
  } catch (error) {
    console.error('Export items error:', error)
    return NextResponse.json(
      { error: '导出失败' },
      { status: 500 }
    )
  }
}

