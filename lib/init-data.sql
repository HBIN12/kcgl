-- 初始化数据脚本
-- 在 Supabase SQL Editor 中执行此脚本

-- 创建入库管理员（密码：admin123）
INSERT INTO users (name, password, role) 
VALUES ('入库管理员', 'admin123', 'inbound_admin')
ON CONFLICT DO NOTHING;

-- 创建库存管理员（密码：admin123）
INSERT INTO users (name, password, role) 
VALUES ('库存管理员1', 'admin123', 'inventory_admin')
ON CONFLICT DO NOTHING;

INSERT INTO users (name, password, role) 
VALUES ('库存管理员2', 'admin123', 'inventory_admin')
ON CONFLICT DO NOTHING;

-- 注意：生产环境应使用密码哈希，这里仅用于演示
-- 示例：使用 bcrypt 哈希 'admin123' 后的值（实际使用时需要在前端或 API 中处理）

