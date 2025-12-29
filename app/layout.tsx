import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '库存物品管理系统',
  description: '库存物品管理系统',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=5',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}

