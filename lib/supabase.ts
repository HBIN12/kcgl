import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

// 客户端使用的 Supabase 实例（使用匿名密钥）
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// 服务端使用的 Supabase 实例（使用服务端密钥，绕过 RLS）
// 注意：服务端密钥应该只在 API 路由中使用，不要暴露到客户端
export const supabaseAdmin = supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : supabase // 如果没有服务端密钥，回退到匿名密钥

