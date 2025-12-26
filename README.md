# 库存物品管理系统

一个基于 Next.js 和 Supabase 的库存物品管理系统，支持入库管理员和库存管理员两种角色。

## 功能特性

- 🔐 用户登录认证（入库管理员、库存管理员）
- 📦 入库管理员：录入物品信息（名称、数量、单价、管理者）
- 📊 库存管理员：查看和编辑物品的出库数量
- 💾 使用 Supabase 作为数据库（无服务器架构）
- 🚀 支持 Vercel 一键部署

## 技术栈

- **前端框架**: Next.js 14 (App Router)
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **数据库**: Supabase (PostgreSQL)
- **部署**: Vercel

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 设置 Supabase

1. 访问 [Supabase](https://supabase.com) 并创建新项目
2. 在 Supabase SQL Editor 中执行 `lib/db-schema.sql` 中的 SQL 语句创建表结构
3. 在 Supabase 中创建初始用户（可以通过 SQL 或 Supabase Dashboard）:

```sql
-- 创建入库管理员
INSERT INTO users (name, password, role) VALUES ('入库管理员1', 'password123', 'inbound_admin');

-- 创建库存管理员
INSERT INTO users (name, password, role) VALUES ('牟炤辉', '9073', 'inventory_admin');
INSERT INTO users (name, password, role) VALUES ('黄歆', '9073', 'inventory_admin');
INSERT INTO users (name, password, role) VALUES ('刘炜', '9073', 'inventory_admin');
INSERT INTO users (name, password, role) VALUES ('卢贤煜', '9073', 'inventory_admin');
INSERT INTO users (name, password, role) VALUES ('杨中原', '9073', 'inventory_admin');
INSERT INTO users (name, password, role) VALUES ('朱建辉', '9073', 'inventory_admin');
```

### 3. 配置环境变量

创建 `.env.local` 文件：

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

在 Supabase Dashboard 的 Settings > API 中可以找到这些值：
- `NEXT_PUBLIC_SUPABASE_URL`: Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: anon/public key
- `SUPABASE_SERVICE_ROLE_KEY`: service_role key（**重要**：用于 API 路由，可以绕过 RLS 限制）

**注意**：`SUPABASE_SERVICE_ROLE_KEY` 是敏感信息，只能用于服务端（API 路由），不要暴露到客户端代码中。

### 3.5. 配置 RLS (Row Level Security)

**重要**：如果遇到查询数据不完整的问题（例如只能看到部分库存管理员），可能是 RLS 策略限制了访问。

在 Supabase SQL Editor 中执行以下 SQL 来禁用 RLS（仅用于开发/测试）：

```sql
-- 禁用 RLS 以允许所有操作
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE items DISABLE ROW LEVEL SECURITY;
```

或者创建允许所有操作的策略（推荐用于生产环境）：

```sql
-- 启用 RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;

-- 创建允许所有操作的策略
CREATE POLICY "Allow all operations on users" ON users FOR ALL USING (true);
CREATE POLICY "Allow all operations on items" ON items FOR ALL USING (true);
```

### 4. 运行开发服务器

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

## 部署到 Vercel

### 1. 推送代码到 GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin your_repo_url
git push -u origin main
```

### 2. 在 Vercel 部署

1. 访问 [Vercel](https://vercel.com)
2. 导入你的 GitHub 仓库
3. 添加环境变量：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. 点击部署

### 3. 配置 Supabase RLS（行级安全）

在 Supabase Dashboard 的 Authentication > Policies 中，你需要配置适当的 RLS 策略，或者暂时禁用 RLS（仅用于开发/测试）。

对于生产环境，建议配置 RLS：

```sql
-- 允许所有用户读取 users 表（用于登录验证）
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow read for all" ON users FOR SELECT USING (true);

-- 允许所有用户读取和写入 items 表（根据实际需求调整）
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all operations" ON items FOR ALL USING (true);
```

## 数据库结构

### users 表
- `id`: UUID (主键)
- `name`: 姓名
- `password`: 密码（生产环境应使用哈希）
- `role`: 角色 ('inbound_admin' 或 'inventory_admin')
- `created_at`: 创建时间

### items 表
- `id`: UUID (主键)
- `name`: 物品名称
- `quantity`: 物品数量
- `price`: 物品单价
- `outbound_quantity`: 出库数量
- `remaining_quantity`: 剩余数量（自动计算）
- `manager_id`: 管理者ID（外键关联 users）
- `notes`: 备注
- `created_at`: 创建时间
- `updated_at`: 更新时间

## 安全注意事项

⚠️ **重要**: 当前实现使用明文密码存储，仅适用于开发/测试环境。

生产环境建议：
1. 使用密码哈希（bcrypt）
2. 配置 Supabase RLS 策略
3. 使用 Supabase Auth 进行身份验证
4. 添加 API 速率限制
5. 使用 HTTPS

## 许可证

MIT

