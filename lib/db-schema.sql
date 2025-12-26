-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('inbound_admin', 'inventory_admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 物品表
CREATE TABLE IF NOT EXISTS items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
  outbound_quantity INTEGER NOT NULL DEFAULT 0 CHECK (outbound_quantity >= 0),
  remaining_quantity INTEGER NOT NULL CHECK (remaining_quantity >= 0),
  manager_id UUID NOT NULL REFERENCES users(id),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_items_manager_id ON items(manager_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- 触发器：自动更新 remaining_quantity
CREATE OR REPLACE FUNCTION update_remaining_quantity()
RETURNS TRIGGER AS $$
BEGIN
  NEW.remaining_quantity = NEW.quantity - NEW.outbound_quantity;
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_remaining_quantity
BEFORE INSERT OR UPDATE ON items
FOR EACH ROW
EXECUTE FUNCTION update_remaining_quantity();

-- 配置 RLS (Row Level Security) 策略
-- 注意：如果使用 Supabase，需要在 Dashboard 中配置 RLS
-- 或者执行以下 SQL 来允许所有操作（仅用于开发/测试）

-- 禁用 users 表的 RLS（允许所有操作）
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- 或者启用 RLS 并创建策略（推荐用于生产环境）
-- ALTER TABLE users ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Allow all operations on users" ON users FOR ALL USING (true);

-- 禁用 items 表的 RLS（允许所有操作）
ALTER TABLE items DISABLE ROW LEVEL SECURITY;

-- 或者启用 RLS 并创建策略（推荐用于生产环境）
-- ALTER TABLE items ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Allow all operations on items" ON items FOR ALL USING (true);

