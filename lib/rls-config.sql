-- RLS (Row Level Security) 配置
-- 如果遇到查询数据不完整的问题（例如只能看到部分库存管理员），请执行此脚本

-- 方案1：禁用 RLS（推荐用于开发/测试环境）
-- 这会允许所有操作，不需要配置策略
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE items DISABLE ROW LEVEL SECURITY;

-- 方案2：启用 RLS 并创建允许所有操作的策略（推荐用于生产环境）
-- 如果上面的方案1已经执行，请先注释掉，然后执行下面的代码
-- ALTER TABLE users ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE items ENABLE ROW LEVEL SECURITY;
-- 
-- CREATE POLICY "Allow all operations on users" ON users FOR ALL USING (true);
-- CREATE POLICY "Allow all operations on items" ON items FOR ALL USING (true);

-- 验证 RLS 状态
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables
WHERE tablename IN ('users', 'items')
ORDER BY tablename;

