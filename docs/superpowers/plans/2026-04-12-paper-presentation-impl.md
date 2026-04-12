# 实验室论文汇报管理系统 - 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个实验室论文汇报管理平台，支持论文池管理、排班轮次、查重、PPT 管理、飞书提醒和统计分析。

**Architecture:** Next.js 15 App Router 全栈应用，Prisma ORM + SQLite 数据库，iron-session 认证，shadcn/ui + Tailwind CSS（Cal.com 设计风格）前端。独立 node-cron 进程处理飞书提醒。Docker Compose 部署。

**Tech Stack:** Next.js 15, TypeScript, Prisma, SQLite, iron-session, shadcn/ui, Tailwind CSS, @dnd-kit, pdf-parse, node-cron

**Design System:** Cal.com 风格 — 黑白灰极简，Cal Sans 标题 + Inter 正文，多层阴影系统，参见项目根目录 `DESIGN.md`

---

## File Structure

```
paper_presentation/
├── DESIGN.md                          # Cal.com 设计规范
├── .env.example                       # 环境变量模板
├── .env                               # 本地环境变量（gitignore）
├── .gitignore
├── next.config.ts                     # Next.js 配置（bodySizeLimit 等）
├── tailwind.config.ts                 # Tailwind 配置（Cal.com 色板/字体）
├── tsconfig.json
├── package.json
├── docker-compose.yml                 # Docker Compose（app + grobid + cron）
├── Dockerfile                         # 多阶段构建
├── .gitlab-ci.yml                     # GitLab CI/CD
├── prisma/
│   ├── schema.prisma                  # 数据模型定义
│   └── seed.ts                        # 种子数据（首个管理员账号）
├── src/
│   ├── lib/
│   │   ├── prisma.ts                  # Prisma 客户端单例
│   │   ├── session.ts                 # iron-session 配置
│   │   ├── auth.ts                    # 认证辅助（getCurrentUser, requireAuth, requireAdmin）
│   │   ├── password.ts                # bcrypt 哈希/验证
│   │   ├── upload.ts                  # 文件上传处理（存储/路径生成）
│   │   ├── dedup.ts                   # 查重逻辑（DOI/标题归一化/模糊匹配）
│   │   ├── semantic-scholar.ts        # Semantic Scholar API 客户端
│   │   ├── grobid.ts                  # GROBID API 客户端
│   │   ├── pdf-parse.ts              # PDF 文本提取（pdf-parse 封装）
│   │   ├── paper-metadata.ts          # 元数据解析编排（S2 → GROBID → 手动）
│   │   ├── feishu.ts                  # 飞书 Webhook 通知
│   │   ├── rotation.ts                # 排班轮次计算逻辑
│   │   └── utils.ts                   # 通用工具（日期/字符串等）
│   ├── app/
│   │   ├── layout.tsx                 # 根布局（字体加载、全局样式）
│   │   ├── globals.css                # Tailwind + Cal.com 自定义样式
│   │   ├── login/
│   │   │   └── page.tsx               # 登录页
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx             # 仪表盘布局（侧边栏 + 顶栏）
│   │   │   ├── page.tsx               # 仪表盘首页
│   │   │   ├── papers/
│   │   │   │   ├── page.tsx           # 论文池列表
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx       # 添加论文（上传/手动/DOI）
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx       # 论文详情
│   │   │   ├── sessions/
│   │   │   │   ├── page.tsx           # 组会列表
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx       # 组会详情
│   │   │   ├── schedule/
│   │   │   │   └── page.tsx           # 排班管理
│   │   │   ├── members/
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx       # 个人档案
│   │   │   ├── stats/
│   │   │   │   └── page.tsx           # 统计面板
│   │   │   └── admin/
│   │   │       ├── members/
│   │   │       │   └── page.tsx       # 成员管理
│   │   │       └── settings/
│   │   │           └── page.tsx       # 系统设置
│   │   ├── share/
│   │   │   └── [token]/
│   │   │       └── page.tsx           # 访客只读视图
│   │   └── api/
│   │       ├── upload/
│   │       │   └── route.ts           # 文件上传 Route Handler
│   │       └── parse-pdf/
│   │           └── route.ts           # PDF 元数据解析 Route Handler
│   ├── actions/
│   │   ├── auth.ts                    # 登录/登出 Server Actions
│   │   ├── papers.ts                  # 论文 CRUD Server Actions
│   │   ├── sessions.ts                # 组会 CRUD Server Actions
│   │   ├── presentations.ts           # 汇报记录 Server Actions
│   │   ├── schedule.ts                # 排班管理 Server Actions
│   │   ├── members.ts                 # 成员管理 Server Actions
│   │   └── settings.ts                # 系统设置 Server Actions
│   └── components/
│       ├── ui/                        # shadcn/ui 组件（自动生成）
│       ├── nav-sidebar.tsx            # 侧边栏导航
│       ├── nav-header.tsx             # 顶部导航栏
│       ├── paper-card.tsx             # 论文卡片
│       ├── paper-form.tsx             # 论文表单（添加/编辑）
│       ├── paper-dedup-alert.tsx      # 查重提示组件
│       ├── session-card.tsx           # 组会卡片
│       ├── presentation-slot.tsx      # 汇报槽位组件
│       ├── schedule-board.tsx         # 排班拖拽面板
│       ├── rotation-list.tsx          # 轮次列表（@dnd-kit）
│       ├── file-upload.tsx            # 文件上传组件（拖拽+进度条）
│       ├── tag-select.tsx             # 标签选择器
│       ├── stats-charts.tsx           # 统计图表
│       └── member-avatar.tsx          # 成员头像组件
├── cron/
│   └── index.ts                       # 定时任务入口（飞书提醒 + Session 自动创建）
└── data/                              # 运行时数据（gitignore，Docker volume）
    ├── db/
    │   └── paper-presentation.db
    └── uploads/
```

---

## Phase 1: 项目初始化与基础设施

### Task 1: Next.js 项目初始化

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `.gitignore`, `.env.example`

- [ ] **Step 1: 创建 Next.js 项目**

```bash
cd /Users/sd3/Desktop/project/paper_presentation
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
```

选择：Yes to all defaults, App Router, src/ directory, import alias `@/*`

- [ ] **Step 2: 安装核心依赖**

```bash
npm install prisma @prisma/client iron-session bcryptjs pdf-parse string-similarity uuid
npm install -D @types/bcryptjs @types/pdf-parse @types/string-similarity @types/uuid tsx
```

- [ ] **Step 3: 安装 UI 依赖**

```bash
npx shadcn@latest init -d
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

shadcn init 时选择：New York style, Zinc color, CSS variables: yes

- [ ] **Step 4: 安装 shadcn 组件**

```bash
npx shadcn@latest add button card input label select badge dialog dropdown-menu table tabs toast separator avatar sheet command popover calendar form textarea tooltip alert-dialog scroll-area
```

- [ ] **Step 5: 创建 .env.example**

```env
# Database
DATABASE_URL="file:./data/db/paper-presentation.db"

# Session
SESSION_SECRET="change-this-to-a-random-32-char-string"

# Semantic Scholar API (free, get key at https://www.semanticscholar.org/product/api)
SEMANTIC_SCHOLAR_API_KEY=""

# GROBID (backup PDF parser)
GROBID_URL="http://localhost:8070"

# Feishu Webhook
FEISHU_WEBHOOK_URL=""

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

- [ ] **Step 6: 复制为 .env 并更新 .gitignore**

```bash
cp .env.example .env
```

在 `.gitignore` 末尾追加：

```
# App data
data/
.env
```

- [ ] **Step 7: 配置 next.config.ts**

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
```

- [ ] **Step 8: Commit**

```bash
git init
git add -A
git commit -m "chore: init Next.js 15 project with dependencies"
```

---

### Task 2: Tailwind + Cal.com 设计主题配置

**Files:**
- Modify: `tailwind.config.ts`
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: 下载 Cal Sans 字体**

```bash
mkdir -p src/fonts
curl -L -o src/fonts/CalSans-SemiBold.woff2 "https://github.com/calcom/font/raw/main/fonts/web/CalSans-SemiBold.woff2"
```

- [ ] **Step 2: 配置 tailwind.config.ts 加入 Cal.com 色板和字体**

```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        charcoal: "#242424",
        midnight: "#111111",
        "mid-gray": "#898989",
        "light-gray": "#f5f5f5",
        "link-blue": "#0099ff",
        "border-gray": "rgba(34, 42, 53, 0.08)",
      },
      fontFamily: {
        cal: ["Cal Sans", "sans-serif"],
        inter: ["Inter", "sans-serif"],
      },
      boxShadow: {
        card: "rgba(19, 19, 22, 0.7) 0px 1px 5px -4px, rgba(34, 42, 53, 0.08) 0px 0px 0px 1px, rgba(34, 42, 53, 0.05) 0px 4px 8px 0px",
        "card-hover": "rgba(19, 19, 22, 0.7) 0px 2px 8px -4px, rgba(34, 42, 53, 0.12) 0px 0px 0px 1px, rgba(34, 42, 53, 0.08) 0px 8px 16px 0px",
        inset: "rgba(0, 0, 0, 0.16) 0px 1px 1.9px 0px inset",
        "btn-highlight": "rgba(255, 255, 255, 0.15) 0px 2px 0px inset",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
```

- [ ] **Step 3: 配置 globals.css 加入 Cal Sans 字体和 Cal.com 基础样式**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@font-face {
  font-family: "Cal Sans";
  src: url("/fonts/CalSans-SemiBold.woff2") format("woff2");
  font-weight: 600;
  font-style: normal;
  font-display: swap;
}

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 0 0% 14%;
    --card: 0 0% 100%;
    --card-foreground: 0 0% 14%;
    --popover: 0 0% 100%;
    --popover-foreground: 0 0% 14%;
    --primary: 0 0% 14%;
    --primary-foreground: 0 0% 100%;
    --secondary: 0 0% 96%;
    --secondary-foreground: 0 0% 14%;
    --muted: 0 0% 96%;
    --muted-foreground: 0 0% 54%;
    --accent: 0 0% 96%;
    --accent-foreground: 0 0% 14%;
    --destructive: 0 84% 60%;
    --destructive-foreground: 0 0% 100%;
    --border: 0 0% 90%;
    --input: 0 0% 90%;
    --ring: 0 0% 14%;
    --radius: 0.5rem;
  }

  * {
    @apply border-border;
  }

  body {
    @apply bg-background text-foreground font-inter antialiased;
  }

  h1, h2, h3 {
    @apply font-cal font-semibold text-charcoal;
  }
}
```

- [ ] **Step 4: 配置 layout.tsx 加载 Inter 字体**

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "论文汇报管理系统",
  description: "实验室组会论文汇报管理平台",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={`${inter.variable} font-inter`}>{children}</body>
    </html>
  );
}
```

- [ ] **Step 5: 将 Cal Sans 字体文件复制到 public 目录**

```bash
mkdir -p public/fonts
cp src/fonts/CalSans-SemiBold.woff2 public/fonts/
```

- [ ] **Step 6: 验证开发服务器启动**

```bash
npm run dev
```

访问 http://localhost:3000 确认无报错。

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "style: configure Cal.com design theme with Tailwind and Cal Sans font"
```

---

### Task 3: Prisma Schema 与数据库

**Files:**
- Create: `prisma/schema.prisma`
- Create: `prisma/seed.ts`
- Create: `src/lib/prisma.ts`

- [ ] **Step 1: 初始化 Prisma**

```bash
npx prisma init --datasource-provider sqlite
```

- [ ] **Step 2: 编写 prisma/schema.prisma**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id            String         @id @default(cuid())
  name          String
  email         String         @unique
  password      String
  role          String         @default("MEMBER") // ADMIN, MEMBER, GUEST
  status        String         @default("ACTIVE") // ACTIVE, GRADUATED, ON_LEAVE
  joinedAt      DateTime       @default(now())
  avatarUrl     String?
  createdAt     DateTime       @default(now())
  papers        Paper[]
  presentations Presentation[]
  rotationOrder RotationOrder?
}

model Paper {
  id            String         @id @default(cuid())
  title         String
  authors       String         @default("")
  doi           String?
  arxivId       String?
  venue         String?
  year          Int?
  abstract      String?
  tags          String         @default("[]") // JSON array
  poolStatus    String         @default("PENDING") // PENDING, RECOMMENDED, CLAIMED, PRESENTED
  pdfPath       String?
  addedById     String
  addedBy       User           @relation(fields: [addedById], references: [id])
  presentations Presentation[]
  createdAt     DateTime       @default(now())
}

model Session {
  id            String         @id @default(cuid())
  date          DateTime
  weekNumber    Int
  status        String         @default("SCHEDULED") // SCHEDULED, COMPLETED
  presentations Presentation[]
  createdAt     DateTime       @default(now())
}

model Presentation {
  id          String   @id @default(cuid())
  sessionId   String
  session     Session  @relation(fields: [sessionId], references: [id])
  paperId     String?
  paper       Paper?   @relation(fields: [paperId], references: [id])
  presenterId String
  presenter   User     @relation(fields: [presenterId], references: [id])
  pptPath     String?
  note        String?
  order       Int      // 1 or 2
  createdAt   DateTime @default(now())
}

model RotationOrder {
  id       String  @id @default(cuid())
  userId   String  @unique
  user     User    @relation(fields: [userId], references: [id])
  order    Int
  isActive Boolean @default(true)
}

model ShareToken {
  id        String   @id @default(cuid())
  token     String   @unique
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
}

model SystemConfig {
  id    String @id @default(cuid())
  key   String @unique
  value String
}
```

- [ ] **Step 3: 创建 src/lib/prisma.ts**

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query"] : [],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// Enable WAL mode for better concurrent read performance
prisma.$executeRawUnsafe("PRAGMA journal_mode=WAL").catch(() => {});
```

- [ ] **Step 4: 创建种子脚本 prisma/seed.ts**

```typescript
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const existingAdmin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash("admin123", 10);
    const admin = await prisma.user.create({
      data: {
        name: "管理员",
        email: "admin@lab.local",
        password: hashedPassword,
        role: "ADMIN",
        status: "ACTIVE",
      },
    });
    await prisma.rotationOrder.create({
      data: {
        userId: admin.id,
        order: 1,
        isActive: true,
      },
    });
    console.log("Created admin user: admin@lab.local / admin123");
  } else {
    console.log("Admin user already exists, skipping seed.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

- [ ] **Step 5: 配置 package.json 种子命令**

在 `package.json` 中添加：

```json
{
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

- [ ] **Step 6: 创建数据目录并运行迁移**

```bash
mkdir -p data/db data/uploads
npx prisma migrate dev --name init
```

- [ ] **Step 7: 运行种子**

```bash
npx prisma db seed
```

Expected: "Created admin user: admin@lab.local / admin123"

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add Prisma schema with all data models and seed script"
```

---

### Task 4: 认证系统（iron-session + 登录页）

**Files:**
- Create: `src/lib/session.ts`
- Create: `src/lib/auth.ts`
- Create: `src/lib/password.ts`
- Create: `src/actions/auth.ts`
- Create: `src/app/login/page.tsx`
- Create: `src/middleware.ts`

- [ ] **Step 1: 创建 src/lib/password.ts**

```typescript
import bcrypt from "bcryptjs";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
```

- [ ] **Step 2: 创建 src/lib/session.ts**

```typescript
import { getIronSession, SessionOptions } from "iron-session";
import { cookies } from "next/headers";

export interface SessionData {
  userId?: string;
  role?: string;
  isLoggedIn: boolean;
}

export const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET || "complex_password_at_least_32_characters_long",
  cookieName: "paper-presentation-session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
  },
};

export async function getSession() {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}
```

- [ ] **Step 3: 创建 src/lib/auth.ts**

```typescript
import { redirect } from "next/navigation";
import { getSession } from "./session";
import { prisma } from "./prisma";

export async function getCurrentUser() {
  const session = await getSession();
  if (!session.isLoggedIn || !session.userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
  });
  return user;
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireAuth();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
```

- [ ] **Step 4: 创建 src/actions/auth.ts**

```typescript
"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { verifyPassword } from "@/lib/password";
import { redirect } from "next/navigation";

export async function loginAction(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "请输入邮箱和密码" };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { error: "邮箱或密码错误" };
  }

  const valid = await verifyPassword(password, user.password);
  if (!valid) {
    return { error: "邮箱或密码错误" };
  }

  const session = await getSession();
  session.userId = user.id;
  session.role = user.role;
  session.isLoggedIn = true;
  await session.save();

  redirect("/");
}

export async function logoutAction() {
  const session = await getSession();
  session.destroy();
  redirect("/login");
}
```

- [ ] **Step 5: 创建 src/app/login/page.tsx**

```tsx
"use client";

import { useActionState } from "react";
import { loginAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(
    async (_prev: { error?: string } | undefined, formData: FormData) => {
      return await loginAction(formData);
    },
    undefined
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <h1 className="font-cal text-3xl font-semibold text-charcoal">
            论文汇报管理
          </h1>
          <p className="mt-2 text-mid-gray">登录以继续</p>
        </div>

        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">邮箱</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="name@lab.local"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">密码</Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="输入密码"
              required
            />
          </div>

          {state?.error && (
            <p className="text-sm text-red-500">{state.error}</p>
          )}

          <Button
            type="submit"
            disabled={isPending}
            className="w-full bg-charcoal text-white hover:opacity-70"
          >
            {isPending ? "登录中..." : "登录"}
          </Button>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 6: 创建 src/middleware.ts 路由保护**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { SessionData, sessionOptions } from "@/lib/session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public routes
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/share") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/fonts") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const response = NextResponse.next();
  const session = await getIronSession<SessionData>(
    request,
    response,
    sessionOptions
  );

  if (!session.isLoggedIn) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Admin-only routes
  if (pathname.startsWith("/admin") && session.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|fonts).*)"],
};
```

- [ ] **Step 7: 验证登录流程**

```bash
npm run dev
```

1. 访问 http://localhost:3000 → 应重定向到 /login
2. 使用 admin@lab.local / admin123 登录 → 应重定向到 /（目前是空白页，正常）

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add authentication with iron-session, login page, and route protection"
```

---

## Phase 2: 仪表盘布局与导航

### Task 5: 仪表盘布局（侧边栏 + 顶栏）

**Files:**
- Create: `src/components/nav-sidebar.tsx`
- Create: `src/components/nav-header.tsx`
- Create: `src/app/(dashboard)/layout.tsx`
- Create: `src/app/(dashboard)/page.tsx`

- [ ] **Step 1: 创建侧边栏组件 src/components/nav-sidebar.tsx**

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Calendar,
  Users,
  BarChart3,
  Settings,
  ClipboardList,
} from "lucide-react";

const navItems = [
  { href: "/", label: "仪表盘", icon: LayoutDashboard },
  { href: "/papers", label: "论文池", icon: BookOpen },
  { href: "/sessions", label: "组会", icon: Calendar },
  { href: "/schedule", label: "排班", icon: ClipboardList },
  { href: "/stats", label: "统计", icon: BarChart3 },
];

const adminItems = [
  { href: "/admin/members", label: "成员管理", icon: Users },
  { href: "/admin/settings", label: "系统设置", icon: Settings },
];

export function NavSidebar({ role }: { role: string }) {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-60 flex-col border-r border-border-gray bg-white">
      <div className="p-6">
        <h2 className="font-cal text-xl font-semibold text-charcoal">
          论文汇报
        </h2>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive
                  ? "bg-light-gray text-charcoal font-medium"
                  : "text-mid-gray hover:bg-light-gray hover:text-charcoal"
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}

        {role === "ADMIN" && (
          <>
            <div className="my-4 border-t border-border-gray" />
            {adminItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? "bg-light-gray text-charcoal font-medium"
                      : "text-mid-gray hover:bg-light-gray hover:text-charcoal"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </>
        )}
      </nav>
    </aside>
  );
}
```

- [ ] **Step 2: 创建顶栏组件 src/components/nav-header.tsx**

```tsx
import { logoutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";

interface NavHeaderProps {
  userName: string;
  userId: string;
}

export function NavHeader({ userName, userId }: NavHeaderProps) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-border-gray bg-white px-6">
      <div />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="flex items-center gap-2">
            <Avatar className="h-7 w-7">
              <AvatarFallback className="bg-charcoal text-white text-xs">
                {userName.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-charcoal">{userName}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/members/${userId}`}>个人档案</Link>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <form action={logoutAction}>
              <button type="submit" className="w-full text-left">
                退出登录
              </button>
            </form>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
```

- [ ] **Step 3: 创建仪表盘布局 src/app/(dashboard)/layout.tsx**

```tsx
import { requireAuth } from "@/lib/auth";
import { NavSidebar } from "@/components/nav-sidebar";
import { NavHeader } from "@/components/nav-header";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth();

  return (
    <div className="flex h-screen overflow-hidden">
      <NavSidebar role={user.role} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <NavHeader userName={user.name} userId={user.id} />
        <main className="flex-1 overflow-y-auto bg-light-gray p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: 创建仪表盘首页 src/app/(dashboard)/page.tsx**

```tsx
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { BookOpen, Calendar, Users, Clock } from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const user = await requireAuth();

  const [paperCount, sessionCount, memberCount, upcomingSession] =
    await Promise.all([
      prisma.paper.count(),
      prisma.session.count({ where: { status: "COMPLETED" } }),
      prisma.user.count({ where: { status: "ACTIVE" } }),
      prisma.session.findFirst({
        where: { status: "SCHEDULED" },
        orderBy: { date: "asc" },
        include: {
          presentations: {
            include: { presenter: true, paper: true },
            orderBy: { order: "asc" },
          },
        },
      }),
    ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-cal text-3xl font-semibold text-charcoal">
          欢迎回来，{user.name}
        </h1>
        <p className="mt-1 text-mid-gray">实验室论文汇报管理平台</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "论文总数", value: paperCount, icon: BookOpen, href: "/papers" },
          { label: "已完成组会", value: sessionCount, icon: Calendar, href: "/sessions" },
          { label: "活跃成员", value: memberCount, icon: Users, href: "/admin/members" },
          { label: "下次组会", value: upcomingSession ? new Date(upcomingSession.date).toLocaleDateString("zh-CN") : "未安排", icon: Clock, href: "/sessions" },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="p-5 shadow-card hover:shadow-card-hover transition-shadow cursor-pointer">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-mid-gray">{stat.label}</p>
                  <p className="mt-1 font-cal text-2xl font-semibold text-charcoal">
                    {stat.value}
                  </p>
                </div>
                <stat.icon className="h-8 w-8 text-mid-gray" />
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {/* Upcoming Session */}
      {upcomingSession && (
        <Card className="p-6 shadow-card">
          <h2 className="font-cal text-xl font-semibold text-charcoal">
            下次组会
          </h2>
          <p className="mt-1 text-sm text-mid-gray">
            {new Date(upcomingSession.date).toLocaleDateString("zh-CN", {
              year: "numeric",
              month: "long",
              day: "numeric",
              weekday: "long",
            })}
            {" · "}第 {upcomingSession.weekNumber} 周
          </p>
          <div className="mt-4 space-y-3">
            {upcomingSession.presentations.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg bg-light-gray p-3"
              >
                <div>
                  <p className="text-sm font-medium text-charcoal">
                    第 {p.order} 篇 · {p.presenter.name}
                  </p>
                  <p className="text-sm text-mid-gray">
                    {p.paper ? p.paper.title : "尚未选择论文"}
                  </p>
                </div>
                <div className="text-sm text-mid-gray">
                  {p.pptPath ? "✓ 已上传 PPT" : "未上传 PPT"}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
```

- [ ] **Step 5: 安装 lucide-react 图标库**

```bash
npm install lucide-react
```

- [ ] **Step 6: 验证仪表盘页面**

```bash
npm run dev
```

登录后应看到带侧边栏的仪表盘页面，显示统计卡片。

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add dashboard layout with sidebar navigation and stats overview"
```

---

## Phase 3: 论文池核心功能

### Task 6: 查重与工具函数

**Files:**
- Create: `src/lib/dedup.ts`
- Create: `src/lib/utils.ts`

- [ ] **Step 1: 创建 src/lib/utils.ts**

```typescript
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function getWeekNumber(date: Date): number {
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const days = Math.floor(
    (date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000)
  );
  return Math.ceil((days + startOfYear.getDay() + 1) / 7);
}
```

- [ ] **Step 2: 创建 src/lib/dedup.ts**

```typescript
import { prisma } from "./prisma";
import { normalizeTitle } from "./utils";
import stringSimilarity from "string-similarity";

export interface DedupResult {
  isDuplicate: boolean;
  confidence: "exact" | "high" | "none";
  matchedPaper?: {
    id: string;
    title: string;
    poolStatus: string;
    similarity?: number;
  };
}

export async function checkDuplicate(
  title: string,
  doi?: string | null
): Promise<DedupResult> {
  // Level 1: DOI exact match
  if (doi) {
    const match = await prisma.paper.findFirst({
      where: { doi },
    });
    if (match) {
      return {
        isDuplicate: true,
        confidence: "exact",
        matchedPaper: {
          id: match.id,
          title: match.title,
          poolStatus: match.poolStatus,
        },
      };
    }
  }

  // Level 2: Normalized title exact match
  const normalized = normalizeTitle(title);
  const allPapers = await prisma.paper.findMany({
    select: { id: true, title: true, poolStatus: true },
  });

  for (const paper of allPapers) {
    if (normalizeTitle(paper.title) === normalized) {
      return {
        isDuplicate: true,
        confidence: "exact",
        matchedPaper: {
          id: paper.id,
          title: paper.title,
          poolStatus: paper.poolStatus,
        },
      };
    }
  }

  // Level 3: Fuzzy title match (threshold >= 0.85)
  const titles = allPapers.map((p) => normalizeTitle(p.title));
  if (titles.length === 0) {
    return { isDuplicate: false, confidence: "none" };
  }

  const bestMatch = stringSimilarity.findBestMatch(normalized, titles);
  if (bestMatch.bestMatch.rating >= 0.85) {
    const matchedPaper = allPapers[bestMatch.bestMatchIndex];
    return {
      isDuplicate: true,
      confidence: "high",
      matchedPaper: {
        id: matchedPaper.id,
        title: matchedPaper.title,
        poolStatus: matchedPaper.poolStatus,
        similarity: Math.round(bestMatch.bestMatch.rating * 100),
      },
    };
  }

  return { isDuplicate: false, confidence: "none" };
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add paper dedup logic with 3-tier matching strategy"
```

---

### Task 7: Semantic Scholar API 客户端

**Files:**
- Create: `src/lib/semantic-scholar.ts`
- Create: `src/lib/pdf-parse.ts`
- Create: `src/lib/paper-metadata.ts`

- [ ] **Step 1: 创建 src/lib/semantic-scholar.ts**

```typescript
interface S2Paper {
  paperId: string;
  title: string;
  authors: { name: string }[];
  year: number | null;
  venue: string;
  externalIds: { DOI?: string; ArXiv?: string } | null;
  abstract: string | null;
}

export async function searchByTitle(
  title: string
): Promise<S2Paper | null> {
  const url = new URL("https://api.semanticscholar.org/graph/v1/paper/search");
  url.searchParams.set("query", title);
  url.searchParams.set(
    "fields",
    "title,authors,year,venue,externalIds,abstract"
  );
  url.searchParams.set("limit", "1");

  const headers: Record<string, string> = {};
  if (process.env.SEMANTIC_SCHOLAR_API_KEY) {
    headers["x-api-key"] = process.env.SEMANTIC_SCHOLAR_API_KEY;
  }

  try {
    const res = await fetch(url.toString(), { headers, signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const data = await res.json();
    return data.data?.[0] ?? null;
  } catch {
    return null;
  }
}

export async function searchByDoi(doi: string): Promise<S2Paper | null> {
  const url = `https://api.semanticscholar.org/graph/v1/paper/DOI:${encodeURIComponent(doi)}?fields=title,authors,year,venue,externalIds,abstract`;

  const headers: Record<string, string> = {};
  if (process.env.SEMANTIC_SCHOLAR_API_KEY) {
    headers["x-api-key"] = process.env.SEMANTIC_SCHOLAR_API_KEY;
  }

  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function searchByArxivId(
  arxivId: string
): Promise<S2Paper | null> {
  const url = `https://api.semanticscholar.org/graph/v1/paper/ARXIV:${encodeURIComponent(arxivId)}?fields=title,authors,year,venue,externalIds,abstract`;

  const headers: Record<string, string> = {};
  if (process.env.SEMANTIC_SCHOLAR_API_KEY) {
    headers["x-api-key"] = process.env.SEMANTIC_SCHOLAR_API_KEY;
  }

  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function formatS2Paper(paper: S2Paper) {
  return {
    title: paper.title,
    authors: paper.authors.map((a) => a.name).join(", "),
    year: paper.year,
    venue: paper.venue || null,
    doi: paper.externalIds?.DOI || null,
    arxivId: paper.externalIds?.ArXiv || null,
    abstract: paper.abstract,
  };
}
```

- [ ] **Step 2: 创建 src/lib/pdf-parse.ts**

```typescript
import pdfParse from "pdf-parse";

export interface PdfExtract {
  candidateTitle: string | null;
  candidateDoi: string | null;
  text: string;
}

export async function extractFromPdf(
  buffer: Buffer
): Promise<PdfExtract> {
  const data = await pdfParse(buffer, { max: 1 }); // Only first page
  const text = data.text || "";

  // Try to extract DOI from text
  const doiMatch = text.match(/10\.\d{4,9}\/[-._;()/:A-Z0-9]+/i);
  const candidateDoi = doiMatch ? doiMatch[0] : null;

  // Try to extract title: first non-empty line that is long enough
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 10);
  const candidateTitle = lines[0] || null;

  // Also check PDF metadata
  const metaTitle = data.info?.Title;
  const title =
    metaTitle && metaTitle.length > 5 ? metaTitle : candidateTitle;

  return {
    candidateTitle: title,
    candidateDoi: candidateDoi,
    text: text.substring(0, 2000), // First 2000 chars for context
  };
}
```

- [ ] **Step 3: 创建 src/lib/paper-metadata.ts**

```typescript
import { extractFromPdf } from "./pdf-parse";
import {
  searchByTitle,
  searchByDoi,
  searchByArxivId,
  formatS2Paper,
} from "./semantic-scholar";

export interface PaperMetadata {
  title: string;
  authors: string;
  year: number | null;
  venue: string | null;
  doi: string | null;
  arxivId: string | null;
  abstract: string | null;
  source: "semantic-scholar" | "pdf-extract" | "manual";
}

export async function parsePdfMetadata(
  buffer: Buffer
): Promise<PaperMetadata> {
  const extract = await extractFromPdf(buffer);

  // Try Semantic Scholar by DOI first
  if (extract.candidateDoi) {
    const paper = await searchByDoi(extract.candidateDoi);
    if (paper) {
      return { ...formatS2Paper(paper), source: "semantic-scholar" };
    }
  }

  // Try Semantic Scholar by title
  if (extract.candidateTitle) {
    const paper = await searchByTitle(extract.candidateTitle);
    if (paper) {
      return { ...formatS2Paper(paper), source: "semantic-scholar" };
    }
  }

  // Fallback: return what we extracted from PDF
  return {
    title: extract.candidateTitle || "",
    authors: "",
    year: null,
    venue: null,
    doi: extract.candidateDoi,
    arxivId: null,
    abstract: null,
    source: "pdf-extract",
  };
}

export async function parseDoiOrArxiv(
  input: string
): Promise<PaperMetadata | null> {
  const trimmed = input.trim();

  // Check if it's a DOI
  const doiMatch = trimmed.match(/^(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)$/i);
  if (doiMatch) {
    const paper = await searchByDoi(doiMatch[1]);
    if (paper) return { ...formatS2Paper(paper), source: "semantic-scholar" };
  }

  // Check if it's an arXiv ID
  const arxivMatch = trimmed.match(/^(\d{4}\.\d{4,5})(v\d+)?$/);
  if (arxivMatch) {
    const paper = await searchByArxivId(arxivMatch[1]);
    if (paper) return { ...formatS2Paper(paper), source: "semantic-scholar" };
  }

  // Check if it's a URL containing DOI or arXiv
  const doiUrlMatch = trimmed.match(/doi\.org\/(10\.\d{4,9}\/[^\s]+)/i);
  if (doiUrlMatch) {
    const paper = await searchByDoi(doiUrlMatch[1]);
    if (paper) return { ...formatS2Paper(paper), source: "semantic-scholar" };
  }

  const arxivUrlMatch = trimmed.match(/arxiv\.org\/abs\/(\d{4}\.\d{4,5})/);
  if (arxivUrlMatch) {
    const paper = await searchByArxivId(arxivUrlMatch[1]);
    if (paper) return { ...formatS2Paper(paper), source: "semantic-scholar" };
  }

  return null;
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add Semantic Scholar API client and PDF metadata extraction"
```

---

### Task 8: 文件上传 API

**Files:**
- Create: `src/lib/upload.ts`
- Create: `src/app/api/upload/route.ts`
- Create: `src/app/api/parse-pdf/route.ts`

- [ ] **Step 1: 创建 src/lib/upload.ts**

```typescript
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuid } from "uuid";

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");

export async function saveFile(
  file: File,
  subdir?: string
): Promise<string> {
  const now = new Date();
  const year = now.getFullYear().toString();
  const month = (now.getMonth() + 1).toString().padStart(2, "0");

  const dir = path.join(UPLOAD_DIR, year, month);
  await mkdir(dir, { recursive: true });

  const ext = path.extname(file.name);
  const filename = `${uuid()}${ext}`;
  const filepath = path.join(dir, filename);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filepath, buffer);

  // Return relative path from UPLOAD_DIR
  return path.join(year, month, filename);
}

export function getAbsolutePath(relativePath: string): string {
  return path.join(UPLOAD_DIR, relativePath);
}
```

- [ ] **Step 2: 创建 src/app/api/upload/route.ts**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { saveFile } from "@/lib/upload";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const maxSize = 50 * 1024 * 1024; // 50MB
  if (file.size > maxSize) {
    return NextResponse.json(
      { error: "File too large (max 50MB)" },
      { status: 400 }
    );
  }

  const allowedTypes = [
    "application/pdf",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ];
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json(
      { error: "Only PDF and PPT/PPTX files are allowed" },
      { status: 400 }
    );
  }

  const relativePath = await saveFile(file);
  return NextResponse.json({ path: relativePath, filename: file.name });
}
```

- [ ] **Step 3: 创建 src/app/api/parse-pdf/route.ts**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { parsePdfMetadata } from "@/lib/paper-metadata";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file || file.type !== "application/pdf") {
    return NextResponse.json(
      { error: "A PDF file is required" },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const metadata = await parsePdfMetadata(buffer);

  return NextResponse.json(metadata);
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add file upload and PDF metadata parsing API routes"
```

---

### Task 9: 论文 CRUD Server Actions 与论文池页面

**Files:**
- Create: `src/actions/papers.ts`
- Create: `src/components/paper-card.tsx`
- Create: `src/components/paper-form.tsx`
- Create: `src/components/paper-dedup-alert.tsx`
- Create: `src/components/tag-select.tsx`
- Create: `src/components/file-upload.tsx`
- Create: `src/app/(dashboard)/papers/page.tsx`
- Create: `src/app/(dashboard)/papers/new/page.tsx`
- Create: `src/app/(dashboard)/papers/[id]/page.tsx`

- [ ] **Step 1: 创建 src/actions/papers.ts**

```typescript
"use server";

import { prisma } from "@/lib/prisma";
import { requireAuth, requireAdmin } from "@/lib/auth";
import { checkDuplicate, DedupResult } from "@/lib/dedup";
import { revalidatePath } from "next/cache";

export async function addPaper(data: {
  title: string;
  authors: string;
  doi?: string;
  arxivId?: string;
  venue?: string;
  year?: number;
  abstract?: string;
  tags: string[];
  pdfPath?: string;
  forceDuplicate?: boolean;
}): Promise<{ success: boolean; paperId?: string; dedup?: DedupResult }> {
  const user = await requireAuth();

  // Check duplicate unless forced
  if (!data.forceDuplicate) {
    const dedup = await checkDuplicate(data.title, data.doi);
    if (dedup.isDuplicate) {
      return { success: false, dedup };
    }
  }

  const paper = await prisma.paper.create({
    data: {
      title: data.title,
      authors: data.authors,
      doi: data.doi || null,
      arxivId: data.arxivId || null,
      venue: data.venue || null,
      year: data.year || null,
      abstract: data.abstract || null,
      tags: JSON.stringify(data.tags),
      pdfPath: data.pdfPath || null,
      addedById: user.id,
    },
  });

  revalidatePath("/papers");
  revalidatePath("/");
  return { success: true, paperId: paper.id };
}

export async function updatePaperStatus(
  paperId: string,
  status: string
) {
  const user = await requireAuth();

  // Only ADMIN can set RECOMMENDED
  if (status === "RECOMMENDED") {
    if (user.role !== "ADMIN") {
      return { error: "只有管理员可以标记推荐" };
    }
  }

  await prisma.paper.update({
    where: { id: paperId },
    data: { poolStatus: status },
  });

  revalidatePath("/papers");
  revalidatePath("/");
}

export async function checkPaperDuplicate(title: string, doi?: string) {
  return checkDuplicate(title, doi || undefined);
}

export async function updatePaperNote(
  paperId: string,
  presentationId: string,
  note: string
) {
  const user = await requireAuth();

  const presentation = await prisma.presentation.findUnique({
    where: { id: presentationId },
  });
  if (!presentation) return { error: "汇报记录不存在" };
  if (presentation.presenterId !== user.id && user.role !== "ADMIN") {
    return { error: "只能修改自己的汇报备注" };
  }

  await prisma.presentation.update({
    where: { id: presentationId },
    data: { note },
  });

  revalidatePath(`/papers/${paperId}`);
}
```

- [ ] **Step 2: 创建 src/components/tag-select.tsx**

```tsx
"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { useState } from "react";

const PRESET_TAGS = [
  "CV",
  "NLP",
  "医学影像",
  "多模态",
  "LLM",
  "强化学习",
  "图神经网络",
  "语音",
  "推荐系统",
  "其他",
];

interface TagSelectProps {
  value: string[];
  onChange: (tags: string[]) => void;
}

export function TagSelect({ value, onChange }: TagSelectProps) {
  const [customTag, setCustomTag] = useState("");

  const toggleTag = (tag: string) => {
    if (value.includes(tag)) {
      onChange(value.filter((t) => t !== tag));
    } else {
      onChange([...value, tag]);
    }
  };

  const addCustomTag = () => {
    const tag = customTag.trim();
    if (tag && !value.includes(tag)) {
      onChange([...value, tag]);
      setCustomTag("");
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {PRESET_TAGS.map((tag) => (
          <Badge
            key={tag}
            variant={value.includes(tag) ? "default" : "outline"}
            className="cursor-pointer"
            onClick={() => toggleTag(tag)}
          >
            {tag}
          </Badge>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={customTag}
          onChange={(e) => setCustomTag(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustomTag())}
          placeholder="自定义标签"
          className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm"
        />
        <Button type="button" variant="outline" size="sm" onClick={addCustomTag}>
          添加
        </Button>
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {value.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1">
              {tag}
              <X
                className="h-3 w-3 cursor-pointer"
                onClick={() => toggleTag(tag)}
              />
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: 创建 src/components/file-upload.tsx**

```tsx
"use client";

import { useCallback, useState } from "react";
import { Upload, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FileUploadProps {
  accept: string;
  onFileSelected: (file: File) => void;
  onClear: () => void;
  selectedFile: File | null;
  uploading?: boolean;
}

export function FileUpload({
  accept,
  onFileSelected,
  onClear,
  selectedFile,
  uploading,
}: FileUploadProps) {
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) onFileSelected(file);
    },
    [onFileSelected]
  );

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
        dragOver
          ? "border-charcoal bg-light-gray"
          : "border-border-gray hover:border-mid-gray"
      }`}
    >
      {selectedFile ? (
        <div className="flex items-center justify-center gap-3">
          <FileText className="h-8 w-8 text-mid-gray" />
          <div className="text-left">
            <p className="text-sm font-medium text-charcoal">
              {selectedFile.name}
            </p>
            <p className="text-xs text-mid-gray">
              {(selectedFile.size / 1024 / 1024).toFixed(1)} MB
            </p>
          </div>
          {!uploading && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClear}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
          {uploading && (
            <p className="text-sm text-mid-gray">上传中...</p>
          )}
        </div>
      ) : (
        <label className="cursor-pointer">
          <Upload className="mx-auto h-10 w-10 text-mid-gray" />
          <p className="mt-2 text-sm text-mid-gray">
            拖拽文件到此处，或点击选择
          </p>
          <p className="text-xs text-mid-gray">支持 PDF, PPT, PPTX（最大 50MB）</p>
          <input
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFileSelected(file);
            }}
          />
        </label>
      )}
    </div>
  );
}
```

- [ ] **Step 4: 创建 src/components/paper-dedup-alert.tsx**

```tsx
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import type { DedupResult } from "@/lib/dedup";

interface PaperDedupAlertProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dedup: DedupResult;
  onForceAdd: () => void;
}

export function PaperDedupAlert({
  open,
  onOpenChange,
  dedup,
  onForceAdd,
}: PaperDedupAlertProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {dedup.confidence === "exact" ? "发现重复论文" : "疑似重复论文"}
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <p>
              已存在相似论文：<strong>{dedup.matchedPaper?.title}</strong>
            </p>
            <p>
              状态：{dedup.matchedPaper?.poolStatus}
              {dedup.matchedPaper?.similarity &&
                ` · 相似度 ${dedup.matchedPaper.similarity}%`}
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消添加</AlertDialogCancel>
          {dedup.confidence === "high" && (
            <AlertDialogAction onClick={onForceAdd}>
              确认不同，仍然添加
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

- [ ] **Step 5: 创建 src/components/paper-card.tsx**

```tsx
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface PaperCardProps {
  id: string;
  title: string;
  authors: string;
  venue?: string | null;
  year?: number | null;
  tags: string[];
  poolStatus: string;
  addedByName: string;
}

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  PENDING: { label: "待汇报", variant: "outline" },
  RECOMMENDED: { label: "推荐", variant: "default" },
  CLAIMED: { label: "已认领", variant: "secondary" },
  PRESENTED: { label: "已汇报", variant: "secondary" },
};

export function PaperCard({
  id, title, authors, venue, year, tags, poolStatus, addedByName,
}: PaperCardProps) {
  const status = statusLabels[poolStatus] || statusLabels.PENDING;

  return (
    <Link href={`/papers/${id}`}>
      <Card className="p-4 shadow-card hover:shadow-card-hover transition-shadow cursor-pointer">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-cal text-base font-semibold text-charcoal line-clamp-2">
            {title}
          </h3>
          <Badge variant={status.variant} className="shrink-0">
            {status.label}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-mid-gray line-clamp-1">{authors}</p>
        <div className="mt-2 flex items-center gap-2 text-xs text-mid-gray">
          {venue && <span>{venue}</span>}
          {venue && year && <span>·</span>}
          {year && <span>{year}</span>}
          <span>·</span>
          <span>添加者: {addedByName}</span>
        </div>
        {tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {tags.map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </Card>
    </Link>
  );
}
```

- [ ] **Step 6: 创建 src/app/(dashboard)/papers/page.tsx**

```tsx
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PaperCard } from "@/components/paper-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { Plus } from "lucide-react";

export default async function PapersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; tag?: string }>;
}) {
  await requireAuth();
  const params = await searchParams;

  const where: Record<string, unknown> = {};
  if (params.status) where.poolStatus = params.status;
  if (params.q) {
    where.title = { contains: params.q };
  }

  const papers = await prisma.paper.findMany({
    where,
    include: { addedBy: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  // Filter by tag in JS (stored as JSON string)
  const filtered = params.tag
    ? papers.filter((p) => {
        const tags: string[] = JSON.parse(p.tags);
        return tags.includes(params.tag!);
      })
    : papers;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-cal text-3xl font-semibold text-charcoal">
          论文池
        </h1>
        <Link href="/papers/new">
          <Button className="bg-charcoal text-white hover:opacity-70">
            <Plus className="mr-2 h-4 w-4" />
            添加论文
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <form className="flex gap-2">
          <Input
            name="q"
            placeholder="搜索论文标题..."
            defaultValue={params.q || ""}
            className="w-64"
          />
          <Button type="submit" variant="outline">
            搜索
          </Button>
        </form>
        <div className="flex gap-2">
          {["全部", "PENDING", "RECOMMENDED", "CLAIMED", "PRESENTED"].map(
            (s) => {
              const label = s === "全部" ? "全部" : { PENDING: "待汇报", RECOMMENDED: "推荐", CLAIMED: "已认领", PRESENTED: "已汇报" }[s];
              const isActive = s === "全部" ? !params.status : params.status === s;
              const href = s === "全部" ? "/papers" : `/papers?status=${s}`;
              return (
                <Link key={s} href={href}>
                  <Button
                    variant={isActive ? "default" : "outline"}
                    size="sm"
                    className={isActive ? "bg-charcoal text-white" : ""}
                  >
                    {label}
                  </Button>
                </Link>
              );
            }
          )}
        </div>
      </div>

      {/* Paper Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((paper) => (
          <PaperCard
            key={paper.id}
            id={paper.id}
            title={paper.title}
            authors={paper.authors}
            venue={paper.venue}
            year={paper.year}
            tags={JSON.parse(paper.tags)}
            poolStatus={paper.poolStatus}
            addedByName={paper.addedBy.name}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 text-center text-mid-gray">
          暂无论文，点击右上角添加
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 7: 创建 src/app/(dashboard)/papers/new/page.tsx**

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addPaper, checkPaperDuplicate } from "@/actions/papers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileUpload } from "@/components/file-upload";
import { TagSelect } from "@/components/tag-select";
import { PaperDedupAlert } from "@/components/paper-dedup-alert";
import type { DedupResult } from "@/lib/dedup";

interface PaperFormData {
  title: string;
  authors: string;
  doi: string;
  arxivId: string;
  venue: string;
  year: string;
  abstract: string;
  tags: string[];
  pdfPath: string;
}

export default function NewPaperPage() {
  const router = useRouter();
  const [form, setForm] = useState<PaperFormData>({
    title: "", authors: "", doi: "", arxivId: "",
    venue: "", year: "", abstract: "", tags: [], pdfPath: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [dedup, setDedup] = useState<DedupResult | null>(null);
  const [showDedup, setShowDedup] = useState(false);

  const updateForm = (field: keyof PaperFormData, value: string | string[]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // Upload PDF and parse metadata
  const handlePdfSelected = async (f: File) => {
    setFile(f);
    setParsing(true);

    try {
      // Upload file
      const uploadForm = new FormData();
      uploadForm.append("file", f);
      const uploadRes = await fetch("/api/upload", { method: "POST", body: uploadForm });
      const uploadData = await uploadRes.json();
      if (uploadData.path) {
        updateForm("pdfPath", uploadData.path);
      }

      // Parse metadata
      const parseForm = new FormData();
      parseForm.append("file", f);
      const parseRes = await fetch("/api/parse-pdf", { method: "POST", body: parseForm });
      const metadata = await parseRes.json();

      if (metadata.title) updateForm("title", metadata.title);
      if (metadata.authors) updateForm("authors", metadata.authors);
      if (metadata.doi) updateForm("doi", metadata.doi);
      if (metadata.arxivId) updateForm("arxivId", metadata.arxivId);
      if (metadata.venue) updateForm("venue", metadata.venue);
      if (metadata.year) updateForm("year", String(metadata.year));
      if (metadata.abstract) updateForm("abstract", metadata.abstract);
    } catch (e) {
      console.error("Parse failed:", e);
    } finally {
      setParsing(false);
    }
  };

  // Lookup by DOI/arXiv
  const handleLookup = async () => {
    const input = form.doi || form.arxivId;
    if (!input) return;
    setLoading(true);
    try {
      const res = await fetch("/api/parse-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      // Use dedicated endpoint for DOI lookup - we'll handle this inline
      // For now, use the Semantic Scholar direct search
    } catch {
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) return;
    setLoading(true);

    const result = await addPaper({
      title: form.title,
      authors: form.authors,
      doi: form.doi || undefined,
      arxivId: form.arxivId || undefined,
      venue: form.venue || undefined,
      year: form.year ? parseInt(form.year) : undefined,
      abstract: form.abstract || undefined,
      tags: form.tags,
      pdfPath: form.pdfPath || undefined,
    });

    if (result.dedup) {
      setDedup(result.dedup);
      setShowDedup(true);
      setLoading(false);
      return;
    }

    if (result.success) {
      router.push("/papers");
    }
    setLoading(false);
  };

  const handleForceAdd = async () => {
    setShowDedup(false);
    setLoading(true);
    const result = await addPaper({
      title: form.title,
      authors: form.authors,
      doi: form.doi || undefined,
      arxivId: form.arxivId || undefined,
      venue: form.venue || undefined,
      year: form.year ? parseInt(form.year) : undefined,
      abstract: form.abstract || undefined,
      tags: form.tags,
      pdfPath: form.pdfPath || undefined,
      forceDuplicate: true,
    });
    if (result.success) router.push("/papers");
    setLoading(false);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-cal text-3xl font-semibold text-charcoal">
        添加论文
      </h1>

      <Tabs defaultValue="upload">
        <TabsList>
          <TabsTrigger value="upload">上传 PDF</TabsTrigger>
          <TabsTrigger value="manual">手动填写</TabsTrigger>
          <TabsTrigger value="doi">DOI / arXiv</TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="mt-4">
          <FileUpload
            accept=".pdf"
            onFileSelected={handlePdfSelected}
            onClear={() => { setFile(null); updateForm("pdfPath", ""); }}
            selectedFile={file}
            uploading={parsing}
          />
          {parsing && (
            <p className="mt-2 text-sm text-mid-gray">正在解析论文元数据...</p>
          )}
        </TabsContent>

        <TabsContent value="doi" className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label>DOI 或 arXiv ID</Label>
            <div className="flex gap-2">
              <Input
                placeholder="例如: 10.1234/xxxxx 或 2301.12345"
                value={form.doi || form.arxivId}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v.match(/^10\./)) updateForm("doi", v);
                  else updateForm("arxivId", v);
                }}
              />
              <Button variant="outline" onClick={handleLookup} disabled={loading}>
                查询
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="manual" className="mt-4">
          <p className="text-sm text-mid-gray">
            手动填写论文信息
          </p>
        </TabsContent>
      </Tabs>

      {/* Common form fields (always visible) */}
      <Card className="space-y-4 p-6 shadow-card">
        <div className="space-y-2">
          <Label>论文标题 *</Label>
          <Input
            value={form.title}
            onChange={(e) => updateForm("title", e.target.value)}
            placeholder="输入论文标题"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>作者</Label>
            <Input
              value={form.authors}
              onChange={(e) => updateForm("authors", e.target.value)}
              placeholder="Author A, Author B"
            />
          </div>
          <div className="space-y-2">
            <Label>年份</Label>
            <Input
              value={form.year}
              onChange={(e) => updateForm("year", e.target.value)}
              placeholder="2025"
              type="number"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>会议/期刊</Label>
            <Input
              value={form.venue}
              onChange={(e) => updateForm("venue", e.target.value)}
              placeholder="例如 CVPR, MICCAI"
            />
          </div>
          <div className="space-y-2">
            <Label>DOI</Label>
            <Input
              value={form.doi}
              onChange={(e) => updateForm("doi", e.target.value)}
              placeholder="10.xxxx/xxxxx"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>摘要</Label>
          <Textarea
            value={form.abstract}
            onChange={(e) => updateForm("abstract", e.target.value)}
            placeholder="论文摘要（可选）"
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label>标签</Label>
          <TagSelect
            value={form.tags}
            onChange={(tags) => updateForm("tags", tags)}
          />
        </div>

        <Button
          onClick={handleSubmit}
          disabled={loading || !form.title.trim()}
          className="w-full bg-charcoal text-white hover:opacity-70"
        >
          {loading ? "添加中..." : "添加到论文池"}
        </Button>
      </Card>

      {dedup && (
        <PaperDedupAlert
          open={showDedup}
          onOpenChange={setShowDedup}
          dedup={dedup}
          onForceAdd={handleForceAdd}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 8: 创建 src/app/(dashboard)/papers/[id]/page.tsx**

```tsx
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { updatePaperStatus } from "@/actions/papers";
import Link from "next/link";

export default async function PaperDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAuth();
  const { id } = await params;

  const paper = await prisma.paper.findUnique({
    where: { id },
    include: {
      addedBy: { select: { name: true } },
      presentations: {
        include: {
          presenter: { select: { id: true, name: true } },
          session: { select: { id: true, date: true, weekNumber: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!paper) notFound();

  const tags: string[] = JSON.parse(paper.tags);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-cal text-2xl font-semibold text-charcoal">
          {paper.title}
        </h1>
        <p className="mt-1 text-mid-gray">{paper.authors}</p>
      </div>

      <Card className="p-6 shadow-card">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-mid-gray">会议/期刊：</span>
            <span className="text-charcoal">{paper.venue || "未知"}</span>
          </div>
          <div>
            <span className="text-mid-gray">年份：</span>
            <span className="text-charcoal">{paper.year || "未知"}</span>
          </div>
          <div>
            <span className="text-mid-gray">DOI：</span>
            <span className="text-charcoal">{paper.doi || "无"}</span>
          </div>
          <div>
            <span className="text-mid-gray">添加者：</span>
            <span className="text-charcoal">{paper.addedBy.name}</span>
          </div>
        </div>

        {tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1">
            {tags.map((tag) => (
              <Badge key={tag} variant="outline">{tag}</Badge>
            ))}
          </div>
        )}

        {paper.abstract && (
          <div className="mt-4">
            <p className="text-sm text-mid-gray">摘要</p>
            <p className="mt-1 text-sm text-charcoal">{paper.abstract}</p>
          </div>
        )}

        {/* Admin actions */}
        {user.role === "ADMIN" && paper.poolStatus === "PENDING" && (
          <form
            action={async () => {
              "use server";
              await updatePaperStatus(paper.id, "RECOMMENDED");
            }}
            className="mt-4"
          >
            <Button type="submit" variant="outline" size="sm">
              标记为推荐汇报
            </Button>
          </form>
        )}
      </Card>

      {/* Presentation History */}
      {paper.presentations.length > 0 && (
        <Card className="p-6 shadow-card">
          <h2 className="font-cal text-lg font-semibold text-charcoal">
            汇报记录
          </h2>
          <div className="mt-4 space-y-3">
            {paper.presentations.map((p) => (
              <div key={p.id} className="rounded-lg bg-light-gray p-3">
                <div className="flex items-center justify-between">
                  <Link
                    href={`/members/${p.presenter.id}`}
                    className="text-sm font-medium text-charcoal hover:underline"
                  >
                    {p.presenter.name}
                  </Link>
                  <Link
                    href={`/sessions/${p.session.id}`}
                    className="text-xs text-mid-gray hover:underline"
                  >
                    {new Date(p.session.date).toLocaleDateString("zh-CN")} · 第{p.session.weekNumber}周
                  </Link>
                </div>
                {p.note && (
                  <p className="mt-1 text-sm text-mid-gray">{p.note}</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
```

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: add paper pool with CRUD, dedup detection, PDF upload, and tag filtering"
```

---

## Phase 4: 组会与排班管理

### Task 10: 排班轮次逻辑

**Files:**
- Create: `src/lib/rotation.ts`
- Create: `src/actions/schedule.ts`

- [ ] **Step 1: 创建 src/lib/rotation.ts**

```typescript
import { prisma } from "./prisma";

export async function getNextPresenter(): Promise<string | null> {
  // Get active rotation order
  const rotations = await prisma.rotationOrder.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
    include: { user: { select: { id: true, name: true, status: true } } },
  });

  const activeRotations = rotations.filter(
    (r) => r.user.status === "ACTIVE"
  );

  if (activeRotations.length === 0) return null;

  // Find the last completed session's presenter
  const lastPresentation = await prisma.presentation.findFirst({
    where: {
      session: { status: "COMPLETED" },
      order: 1, // Primary presenter
    },
    orderBy: { session: { date: "desc" } },
  });

  if (!lastPresentation) {
    return activeRotations[0].userId;
  }

  // Find the next person in rotation
  const lastIndex = activeRotations.findIndex(
    (r) => r.userId === lastPresentation.presenterId
  );
  const nextIndex = (lastIndex + 1) % activeRotations.length;
  return activeRotations[nextIndex].userId;
}

export async function getRotationList() {
  return prisma.rotationOrder.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
    include: {
      user: { select: { id: true, name: true, status: true, email: true } },
    },
  });
}
```

- [ ] **Step 2: 创建 src/actions/schedule.ts**

```typescript
"use server";

import { prisma } from "@/lib/prisma";
import { requireAuth, requireAdmin } from "@/lib/auth";
import { getNextPresenter } from "@/lib/rotation";
import { getWeekNumber } from "@/lib/utils";
import { revalidatePath } from "next/cache";

export async function createSession(date: string) {
  await requireAdmin();

  const sessionDate = new Date(date);
  const weekNumber = getWeekNumber(sessionDate);

  const nextPresenterId = await getNextPresenter();

  const session = await prisma.session.create({
    data: {
      date: sessionDate,
      weekNumber,
      status: "SCHEDULED",
      presentations: {
        create: [
          { presenterId: nextPresenterId!, order: 1 },
          { presenterId: nextPresenterId!, order: 2 },
        ],
      },
    },
  });

  revalidatePath("/sessions");
  revalidatePath("/schedule");
  revalidatePath("/");
  return session;
}

export async function updatePresenter(
  presentationId: string,
  newPresenterId: string
) {
  const user = await requireAuth();

  const presentation = await prisma.presentation.findUnique({
    where: { id: presentationId },
  });
  if (!presentation) return { error: "汇报记录不存在" };

  // Member can only change their own presentations
  if (user.role !== "ADMIN" && presentation.presenterId !== user.id) {
    return { error: "只能修改自己的汇报安排" };
  }

  await prisma.presentation.update({
    where: { id: presentationId },
    data: { presenterId: newPresenterId },
  });

  revalidatePath("/sessions");
  revalidatePath("/schedule");
}

export async function assignPaperToPresentation(
  presentationId: string,
  paperId: string
) {
  const user = await requireAuth();

  const presentation = await prisma.presentation.findUnique({
    where: { id: presentationId },
  });
  if (!presentation) return { error: "汇报记录不存在" };
  if (user.role !== "ADMIN" && presentation.presenterId !== user.id) {
    return { error: "只能修改自己的汇报安排" };
  }

  await prisma.$transaction([
    prisma.presentation.update({
      where: { id: presentationId },
      data: { paperId },
    }),
    prisma.paper.update({
      where: { id: paperId },
      data: { poolStatus: "CLAIMED" },
    }),
  ]);

  revalidatePath("/sessions");
  revalidatePath("/papers");
}

export async function completeSession(sessionId: string) {
  await requireAdmin();

  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { presentations: true },
  });
  if (!session) return { error: "组会不存在" };

  // Mark session as completed and papers as presented
  const paperIds = session.presentations
    .filter((p) => p.paperId)
    .map((p) => p.paperId!);

  await prisma.$transaction([
    prisma.session.update({
      where: { id: sessionId },
      data: { status: "COMPLETED" },
    }),
    ...paperIds.map((pid) =>
      prisma.paper.update({
        where: { id: pid },
        data: { poolStatus: "PRESENTED" },
      })
    ),
  ]);

  revalidatePath("/sessions");
  revalidatePath("/papers");
  revalidatePath("/");
}

export async function reorderRotation(orderedUserIds: string[]) {
  await requireAdmin();

  await prisma.$transaction(
    orderedUserIds.map((userId, index) =>
      prisma.rotationOrder.updateMany({
        where: { userId },
        data: { order: index + 1 },
      })
    )
  );

  revalidatePath("/schedule");
}

export async function uploadPpt(
  presentationId: string,
  pptPath: string
) {
  const user = await requireAuth();

  const presentation = await prisma.presentation.findUnique({
    where: { id: presentationId },
  });
  if (!presentation) return { error: "汇报记录不存在" };
  if (user.role !== "ADMIN" && presentation.presenterId !== user.id) {
    return { error: "只能上传自己的 PPT" };
  }

  await prisma.presentation.update({
    where: { id: presentationId },
    data: { pptPath },
  });

  revalidatePath("/sessions");
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add rotation logic and session/schedule server actions"
```

---

### Task 11: 组会页面

**Files:**
- Create: `src/app/(dashboard)/sessions/page.tsx`
- Create: `src/app/(dashboard)/sessions/[id]/page.tsx`
- Create: `src/components/session-card.tsx`
- Create: `src/components/presentation-slot.tsx`

- [ ] **Step 1: 创建 src/components/session-card.tsx**

```tsx
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface SessionCardProps {
  id: string;
  date: Date;
  weekNumber: number;
  status: string;
  presentations: {
    order: number;
    presenterName: string;
    paperTitle: string | null;
    hasPpt: boolean;
  }[];
}

export function SessionCard({ id, date, weekNumber, status, presentations }: SessionCardProps) {
  return (
    <Link href={`/sessions/${id}`}>
      <Card className="p-5 shadow-card hover:shadow-card-hover transition-shadow cursor-pointer">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-cal text-lg font-semibold text-charcoal">
              第 {weekNumber} 周组会
            </h3>
            <p className="text-sm text-mid-gray">
              {new Date(date).toLocaleDateString("zh-CN", {
                year: "numeric", month: "long", day: "numeric", weekday: "long",
              })}
            </p>
          </div>
          <Badge variant={status === "COMPLETED" ? "secondary" : "outline"}>
            {status === "COMPLETED" ? "已完成" : "待进行"}
          </Badge>
        </div>
        <div className="mt-3 space-y-2">
          {presentations.map((p) => (
            <div key={p.order} className="flex items-center gap-2 text-sm">
              <span className="text-mid-gray">第{p.order}篇</span>
              <span className="font-medium text-charcoal">{p.presenterName}</span>
              <span className="text-mid-gray">·</span>
              <span className="text-mid-gray truncate">
                {p.paperTitle || "未选择论文"}
              </span>
              {p.hasPpt && <Badge variant="outline" className="text-xs">PPT</Badge>}
            </div>
          ))}
        </div>
      </Card>
    </Link>
  );
}
```

- [ ] **Step 2: 创建 src/app/(dashboard)/sessions/page.tsx**

```tsx
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SessionCard } from "@/components/session-card";
import { Button } from "@/components/ui/button";
import { createSession } from "@/actions/schedule";
import { Plus } from "lucide-react";

export default async function SessionsPage() {
  const user = await requireAuth();

  const sessions = await prisma.session.findMany({
    include: {
      presentations: {
        include: {
          presenter: { select: { name: true } },
          paper: { select: { title: true } },
        },
        orderBy: { order: "asc" },
      },
    },
    orderBy: { date: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-cal text-3xl font-semibold text-charcoal">
          组会记录
        </h1>
        {user.role === "ADMIN" && (
          <form
            action={async (formData: FormData) => {
              "use server";
              const date = formData.get("date") as string;
              if (date) await createSession(date);
            }}
            className="flex gap-2"
          >
            <input
              type="date"
              name="date"
              className="rounded-md border border-input px-3 py-2 text-sm"
              required
            />
            <Button type="submit" className="bg-charcoal text-white hover:opacity-70">
              <Plus className="mr-2 h-4 w-4" />
              创建组会
            </Button>
          </form>
        )}
      </div>

      <div className="space-y-4">
        {sessions.map((session) => (
          <SessionCard
            key={session.id}
            id={session.id}
            date={session.date}
            weekNumber={session.weekNumber}
            status={session.status}
            presentations={session.presentations.map((p) => ({
              order: p.order,
              presenterName: p.presenter.name,
              paperTitle: p.paper?.title || null,
              hasPpt: !!p.pptPath,
            }))}
          />
        ))}
        {sessions.length === 0 && (
          <div className="py-12 text-center text-mid-gray">
            暂无组会记录
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 创建 src/app/(dashboard)/sessions/[id]/page.tsx**

```tsx
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  completeSession,
  assignPaperToPresentation,
  uploadPpt,
} from "@/actions/schedule";
import { updatePaperNote } from "@/actions/papers";
import Link from "next/link";

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAuth();
  const { id } = await params;

  const session = await prisma.session.findUnique({
    where: { id },
    include: {
      presentations: {
        include: {
          presenter: { select: { id: true, name: true } },
          paper: { select: { id: true, title: true, authors: true, venue: true, year: true } },
        },
        orderBy: { order: "asc" },
      },
    },
  });

  if (!session) notFound();

  // Get available papers for selection
  const availablePapers = await prisma.paper.findMany({
    where: { poolStatus: { in: ["PENDING", "RECOMMENDED"] } },
    select: { id: true, title: true, authors: true },
    orderBy: { createdAt: "desc" },
  });

  const members = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-cal text-2xl font-semibold text-charcoal">
            第 {session.weekNumber} 周组会
          </h1>
          <p className="mt-1 text-mid-gray">
            {new Date(session.date).toLocaleDateString("zh-CN", {
              year: "numeric", month: "long", day: "numeric", weekday: "long",
            })}
          </p>
        </div>
        <Badge variant={session.status === "COMPLETED" ? "secondary" : "outline"}>
          {session.status === "COMPLETED" ? "已完成" : "待进行"}
        </Badge>
      </div>

      {/* Presentations */}
      {session.presentations.map((p) => (
        <Card key={p.id} className="p-6 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="font-cal text-lg font-semibold text-charcoal">
              第 {p.order} 篇
            </h2>
            <span className="text-sm text-mid-gray">
              汇报人：
              <Link
                href={`/members/${p.presenter.id}`}
                className="text-charcoal hover:underline"
              >
                {p.presenter.name}
              </Link>
            </span>
          </div>

          {p.paper ? (
            <div className="mt-3 rounded-lg bg-light-gray p-3">
              <Link href={`/papers/${p.paper.id}`} className="hover:underline">
                <p className="font-medium text-charcoal">{p.paper.title}</p>
              </Link>
              <p className="text-sm text-mid-gray">
                {p.paper.authors}
                {p.paper.venue && ` · ${p.paper.venue}`}
                {p.paper.year && ` · ${p.paper.year}`}
              </p>
            </div>
          ) : (
            session.status === "SCHEDULED" && (
              <form
                action={async (formData: FormData) => {
                  "use server";
                  const paperId = formData.get("paperId") as string;
                  if (paperId) await assignPaperToPresentation(p.id, paperId);
                }}
                className="mt-3"
              >
                <select
                  name="paperId"
                  className="w-full rounded-md border border-input px-3 py-2 text-sm"
                >
                  <option value="">选择论文...</option>
                  {availablePapers.map((paper) => (
                    <option key={paper.id} value={paper.id}>
                      {paper.title}
                    </option>
                  ))}
                </select>
                <Button type="submit" size="sm" variant="outline" className="mt-2">
                  确认选择
                </Button>
              </form>
            )
          )}

          {/* PPT status */}
          <div className="mt-3 text-sm">
            {p.pptPath ? (
              <span className="text-green-600">✓ PPT 已上传</span>
            ) : (
              <span className="text-mid-gray">未上传 PPT</span>
            )}
          </div>

          {/* Note */}
          {p.note && (
            <div className="mt-3 rounded-lg border border-border-gray p-3">
              <p className="text-xs text-mid-gray">汇报备注</p>
              <p className="text-sm text-charcoal">{p.note}</p>
            </div>
          )}
        </Card>
      ))}

      {/* Complete session button */}
      {user.role === "ADMIN" && session.status === "SCHEDULED" && (
        <form
          action={async () => {
            "use server";
            await completeSession(session.id);
          }}
        >
          <Button type="submit" className="w-full bg-charcoal text-white hover:opacity-70">
            标记组会已完成
          </Button>
        </form>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add session list and detail pages with paper assignment"
```

---

### Task 12: 排班管理页面（含拖拽排序）

**Files:**
- Create: `src/components/rotation-list.tsx`
- Create: `src/app/(dashboard)/schedule/page.tsx`

- [ ] **Step 1: 创建 src/components/rotation-list.tsx**

```tsx
"use client";

import { useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { reorderRotation } from "@/actions/schedule";

interface RotationItem {
  id: string;
  userId: string;
  userName: string;
  order: number;
  userStatus: string;
}

function SortableItem({ item }: { item: RotationItem }) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: item.userId });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 rounded-lg bg-white p-3 shadow-card"
    >
      <button {...attributes} {...listeners} className="cursor-grab text-mid-gray hover:text-charcoal">
        <GripVertical className="h-4 w-4" />
      </button>
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-charcoal text-xs text-white">
        {item.order}
      </span>
      <span className="font-medium text-charcoal">{item.userName}</span>
      <Badge variant="outline" className="ml-auto text-xs">
        {item.userStatus === "ACTIVE" ? "在读" : item.userStatus === "GRADUATED" ? "毕业" : "休学"}
      </Badge>
    </div>
  );
}

export function RotationList({ items }: { items: RotationItem[] }) {
  const [order, setOrder] = useState(items);
  const [dirty, setDirty] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = order.findIndex((i) => i.userId === active.id);
    const newIndex = order.findIndex((i) => i.userId === over.id);
    const newOrder = arrayMove(order, oldIndex, newIndex).map((item, idx) => ({
      ...item,
      order: idx + 1,
    }));
    setOrder(newOrder);
    setDirty(true);
  };

  const handleSave = async () => {
    await reorderRotation(order.map((i) => i.userId));
    setDirty(false);
  };

  return (
    <div className="space-y-4">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={order.map((i) => i.userId)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2">
            {order.map((item) => (
              <SortableItem key={item.userId} item={item} />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {dirty && (
        <Button
          onClick={handleSave}
          className="bg-charcoal text-white hover:opacity-70"
        >
          保存排序
        </Button>
      )}
    </div>
  );
}
```

- [ ] **Step 2: 创建 src/app/(dashboard)/schedule/page.tsx**

```tsx
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { RotationList } from "@/components/rotation-list";

export default async function SchedulePage() {
  const user = await requireAuth();

  const rotations = await prisma.rotationOrder.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
    include: { user: { select: { id: true, name: true, status: true } } },
  });

  const upcomingSessions = await prisma.session.findMany({
    where: { status: "SCHEDULED" },
    include: {
      presentations: {
        include: { presenter: { select: { name: true } }, paper: { select: { title: true } } },
        orderBy: { order: "asc" },
      },
    },
    orderBy: { date: "asc" },
    take: 5,
  });

  const items = rotations.map((r) => ({
    id: r.id,
    userId: r.userId,
    userName: r.user.name,
    order: r.order,
    userStatus: r.user.status,
  }));

  return (
    <div className="space-y-8">
      <h1 className="font-cal text-3xl font-semibold text-charcoal">排班管理</h1>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Rotation Order */}
        <div>
          <h2 className="mb-4 font-cal text-xl font-semibold text-charcoal">
            轮次顺序
          </h2>
          <p className="mb-4 text-sm text-mid-gray">
            {user.role === "ADMIN"
              ? "拖拽调整轮次顺序"
              : "当前轮次顺序"}
          </p>
          <RotationList items={items} />
        </div>

        {/* Upcoming Sessions */}
        <div>
          <h2 className="mb-4 font-cal text-xl font-semibold text-charcoal">
            近期组会安排
          </h2>
          <div className="space-y-3">
            {upcomingSessions.map((session) => (
              <Card key={session.id} className="p-4 shadow-card">
                <p className="font-medium text-charcoal">
                  第 {session.weekNumber} 周 ·{" "}
                  {new Date(session.date).toLocaleDateString("zh-CN")}
                </p>
                <div className="mt-2 space-y-1">
                  {session.presentations.map((p) => (
                    <p key={p.id} className="text-sm text-mid-gray">
                      第{p.order}篇: {p.presenter.name}
                      {p.paper && ` — ${p.paper.title}`}
                    </p>
                  ))}
                </div>
              </Card>
            ))}
            {upcomingSessions.length === 0 && (
              <p className="text-sm text-mid-gray">暂无安排</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add schedule page with drag-and-drop rotation ordering"
```

---

## Phase 5: 成员管理、个人档案与统计

### Task 13: 成员管理与个人档案

**Files:**
- Create: `src/actions/members.ts`
- Create: `src/app/(dashboard)/admin/members/page.tsx`
- Create: `src/app/(dashboard)/members/[id]/page.tsx`

- [ ] **Step 1: 创建 src/actions/members.ts**

```typescript
"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { revalidatePath } from "next/cache";

export async function addMember(formData: FormData) {
  await requireAdmin();

  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const role = (formData.get("role") as string) || "MEMBER";

  if (!name || !email || !password) {
    return { error: "请填写完整信息" };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "邮箱已存在" };

  const hashedPassword = await hashPassword(password);
  const maxOrder = await prisma.rotationOrder.findFirst({
    orderBy: { order: "desc" },
  });

  const user = await prisma.user.create({
    data: { name, email, password: hashedPassword, role, status: "ACTIVE" },
  });

  await prisma.rotationOrder.create({
    data: {
      userId: user.id,
      order: (maxOrder?.order ?? 0) + 1,
      isActive: true,
    },
  });

  revalidatePath("/admin/members");
  revalidatePath("/schedule");
  return { success: true };
}

export async function updateMemberStatus(userId: string, status: string) {
  await requireAdmin();

  await prisma.user.update({
    where: { id: userId },
    data: { status },
  });

  // Deactivate from rotation if not active
  if (status !== "ACTIVE") {
    await prisma.rotationOrder.updateMany({
      where: { userId },
      data: { isActive: false },
    });
  } else {
    await prisma.rotationOrder.updateMany({
      where: { userId },
      data: { isActive: true },
    });
  }

  revalidatePath("/admin/members");
  revalidatePath("/schedule");
}

export async function updateMemberRole(userId: string, role: string) {
  await requireAdmin();
  await prisma.user.update({ where: { id: userId }, data: { role } });
  revalidatePath("/admin/members");
}
```

- [ ] **Step 2: 创建 src/app/(dashboard)/admin/members/page.tsx**

```tsx
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addMember, updateMemberStatus, updateMemberRole } from "@/actions/members";
import Link from "next/link";

export default async function MembersAdminPage() {
  await requireAdmin();

  const members = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { presentations: true, papers: true } },
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="font-cal text-3xl font-semibold text-charcoal">成员管理</h1>

      {/* Add member form */}
      <Card className="p-6 shadow-card">
        <h2 className="font-cal text-lg font-semibold text-charcoal">添加成员</h2>
        <form action={addMember} className="mt-4 grid grid-cols-4 gap-4">
          <div className="space-y-1">
            <Label>姓名</Label>
            <Input name="name" placeholder="姓名" required />
          </div>
          <div className="space-y-1">
            <Label>邮箱</Label>
            <Input name="email" type="email" placeholder="email@lab.local" required />
          </div>
          <div className="space-y-1">
            <Label>密码</Label>
            <Input name="password" type="password" placeholder="初始密码" required />
          </div>
          <div className="flex items-end">
            <Button type="submit" className="bg-charcoal text-white hover:opacity-70">
              添加
            </Button>
          </div>
        </form>
      </Card>

      {/* Members list */}
      <div className="space-y-3">
        {members.map((member) => (
          <Card key={member.id} className="flex items-center justify-between p-4 shadow-card">
            <div className="flex items-center gap-4">
              <Link href={`/members/${member.id}`} className="hover:underline">
                <span className="font-medium text-charcoal">{member.name}</span>
              </Link>
              <span className="text-sm text-mid-gray">{member.email}</span>
              <Badge variant="outline">{member.role}</Badge>
              <Badge
                variant={member.status === "ACTIVE" ? "default" : "secondary"}
              >
                {member.status === "ACTIVE" ? "在读" : member.status === "GRADUATED" ? "毕业" : "休学"}
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-sm text-mid-gray">
              <span>汇报 {member._count.presentations} 次</span>
              <span>·</span>
              <span>添加 {member._count.papers} 篇</span>
              <div className="ml-4 flex gap-1">
                {member.status === "ACTIVE" && (
                  <form action={async () => { "use server"; await updateMemberStatus(member.id, "GRADUATED"); }}>
                    <Button type="submit" variant="ghost" size="sm">标记毕业</Button>
                  </form>
                )}
                {member.status !== "ACTIVE" && (
                  <form action={async () => { "use server"; await updateMemberStatus(member.id, "ACTIVE"); }}>
                    <Button type="submit" variant="ghost" size="sm">恢复在读</Button>
                  </form>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 创建 src/app/(dashboard)/members/[id]/page.tsx**

```tsx
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAuth();
  const { id } = await params;

  const member = await prisma.user.findUnique({
    where: { id },
    include: {
      presentations: {
        include: {
          paper: { select: { id: true, title: true, tags: true, venue: true, year: true } },
          session: { select: { id: true, date: true, weekNumber: true } },
        },
        orderBy: { session: { date: "desc" } },
      },
      papers: {
        select: { id: true, title: true, poolStatus: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!member) notFound();

  // Tag distribution
  const tagCounts: Record<string, number> = {};
  member.presentations.forEach((p) => {
    if (p.paper) {
      const tags: string[] = JSON.parse(p.paper.tags);
      tags.forEach((t) => { tagCounts[t] = (tagCounts[t] || 0) + 1; });
    }
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-cal text-3xl font-semibold text-charcoal">
          {member.name}
        </h1>
        <div className="mt-1 flex items-center gap-2 text-mid-gray">
          <span>{member.email}</span>
          <Badge variant="outline">{member.role}</Badge>
          <Badge variant={member.status === "ACTIVE" ? "default" : "secondary"}>
            {member.status === "ACTIVE" ? "在读" : member.status === "GRADUATED" ? "毕业" : "休学"}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-mid-gray">
          加入时间：{new Date(member.joinedAt).toLocaleDateString("zh-CN")}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-4 text-center shadow-card">
          <p className="font-cal text-2xl font-semibold text-charcoal">
            {member.presentations.length}
          </p>
          <p className="text-sm text-mid-gray">汇报次数</p>
        </Card>
        <Card className="p-4 text-center shadow-card">
          <p className="font-cal text-2xl font-semibold text-charcoal">
            {member.papers.length}
          </p>
          <p className="text-sm text-mid-gray">添加论文</p>
        </Card>
        <Card className="p-4 text-center shadow-card">
          <p className="font-cal text-2xl font-semibold text-charcoal">
            {Object.keys(tagCounts).length}
          </p>
          <p className="text-sm text-mid-gray">涉及方向</p>
        </Card>
      </div>

      {/* Tag distribution */}
      {Object.keys(tagCounts).length > 0 && (
        <Card className="p-6 shadow-card">
          <h2 className="font-cal text-lg font-semibold text-charcoal">研究方向分布</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(tagCounts)
              .sort(([, a], [, b]) => b - a)
              .map(([tag, count]) => (
                <Badge key={tag} variant="outline">
                  {tag} ({count})
                </Badge>
              ))}
          </div>
        </Card>
      )}

      {/* Presentation history */}
      <Card className="p-6 shadow-card">
        <h2 className="font-cal text-lg font-semibold text-charcoal">汇报历史</h2>
        <div className="mt-4 space-y-3">
          {member.presentations.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-lg bg-light-gray p-3">
              <div>
                {p.paper ? (
                  <Link href={`/papers/${p.paper.id}`} className="text-sm font-medium text-charcoal hover:underline">
                    {p.paper.title}
                  </Link>
                ) : (
                  <span className="text-sm text-mid-gray">未选择论文</span>
                )}
                {p.paper?.venue && (
                  <span className="text-xs text-mid-gray"> · {p.paper.venue} {p.paper.year}</span>
                )}
              </div>
              <Link href={`/sessions/${p.session.id}`} className="text-xs text-mid-gray hover:underline">
                {new Date(p.session.date).toLocaleDateString("zh-CN")}
              </Link>
            </div>
          ))}
          {member.presentations.length === 0 && (
            <p className="text-sm text-mid-gray">暂无汇报记录</p>
          )}
        </div>
      </Card>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add member management and personal profile pages"
```

---

### Task 14: 统计面板

**Files:**
- Create: `src/app/(dashboard)/stats/page.tsx`

- [ ] **Step 1: 创建 src/app/(dashboard)/stats/page.tsx**

```tsx
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function StatsPage() {
  await requireAuth();

  const [papers, presentations, members] = await Promise.all([
    prisma.paper.findMany({
      select: { tags: true, venue: true, year: true, poolStatus: true },
    }),
    prisma.presentation.findMany({
      include: { presenter: { select: { name: true } } },
    }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true },
    }),
  ]);

  // Venue distribution
  const venueCounts: Record<string, number> = {};
  papers.forEach((p) => {
    if (p.venue) venueCounts[p.venue] = (venueCounts[p.venue] || 0) + 1;
  });

  // Tag distribution
  const tagCounts: Record<string, number> = {};
  papers.forEach((p) => {
    const tags: string[] = JSON.parse(p.tags);
    tags.forEach((t) => { tagCounts[t] = (tagCounts[t] || 0) + 1; });
  });

  // Presenter frequency
  const presenterCounts: Record<string, number> = {};
  presentations.forEach((p) => {
    presenterCounts[p.presenter.name] = (presenterCounts[p.presenter.name] || 0) + 1;
  });

  // Status breakdown
  const statusCounts: Record<string, number> = {};
  papers.forEach((p) => {
    statusCounts[p.poolStatus] = (statusCounts[p.poolStatus] || 0) + 1;
  });

  // Year distribution
  const yearCounts: Record<string, number> = {};
  papers.forEach((p) => {
    if (p.year) yearCounts[String(p.year)] = (yearCounts[String(p.year)] || 0) + 1;
  });

  return (
    <div className="space-y-8">
      <h1 className="font-cal text-3xl font-semibold text-charcoal">统计面板</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Venue Distribution */}
        <Card className="p-6 shadow-card">
          <h2 className="font-cal text-lg font-semibold text-charcoal">论文来源分布</h2>
          <div className="mt-4 space-y-2">
            {Object.entries(venueCounts)
              .sort(([, a], [, b]) => b - a)
              .map(([venue, count]) => (
                <div key={venue} className="flex items-center justify-between">
                  <span className="text-sm text-charcoal">{venue}</span>
                  <div className="flex items-center gap-2">
                    <div className="h-2 rounded-full bg-charcoal" style={{ width: `${Math.max(count * 20, 8)}px` }} />
                    <span className="text-sm text-mid-gray">{count}</span>
                  </div>
                </div>
              ))}
            {Object.keys(venueCounts).length === 0 && (
              <p className="text-sm text-mid-gray">暂无数据</p>
            )}
          </div>
        </Card>

        {/* Tag Distribution */}
        <Card className="p-6 shadow-card">
          <h2 className="font-cal text-lg font-semibold text-charcoal">标签分布</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.entries(tagCounts)
              .sort(([, a], [, b]) => b - a)
              .map(([tag, count]) => (
                <Badge key={tag} variant="outline" className="text-sm">
                  {tag} ({count})
                </Badge>
              ))}
            {Object.keys(tagCounts).length === 0 && (
              <p className="text-sm text-mid-gray">暂无数据</p>
            )}
          </div>
        </Card>

        {/* Presenter Frequency */}
        <Card className="p-6 shadow-card">
          <h2 className="font-cal text-lg font-semibold text-charcoal">成员汇报频次</h2>
          <div className="mt-4 space-y-2">
            {Object.entries(presenterCounts)
              .sort(([, a], [, b]) => b - a)
              .map(([name, count]) => (
                <div key={name} className="flex items-center justify-between">
                  <span className="text-sm text-charcoal">{name}</span>
                  <div className="flex items-center gap-2">
                    <div className="h-2 rounded-full bg-charcoal" style={{ width: `${Math.max(count * 20, 8)}px` }} />
                    <span className="text-sm text-mid-gray">{count} 次</span>
                  </div>
                </div>
              ))}
          </div>
        </Card>

        {/* Paper Status */}
        <Card className="p-6 shadow-card">
          <h2 className="font-cal text-lg font-semibold text-charcoal">论文池状态</h2>
          <div className="mt-4 grid grid-cols-2 gap-4">
            {[
              { key: "PENDING", label: "待汇报" },
              { key: "RECOMMENDED", label: "推荐" },
              { key: "CLAIMED", label: "已认领" },
              { key: "PRESENTED", label: "已汇报" },
            ].map((s) => (
              <div key={s.key} className="text-center">
                <p className="font-cal text-2xl font-semibold text-charcoal">
                  {statusCounts[s.key] || 0}
                </p>
                <p className="text-sm text-mid-gray">{s.label}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add statistics dashboard with venue, tag, and member charts"
```

---

## Phase 6: 系统设置、访客模式与通知

### Task 15: 系统设置与访客分享

**Files:**
- Create: `src/actions/settings.ts`
- Create: `src/app/(dashboard)/admin/settings/page.tsx`
- Create: `src/app/share/[token]/page.tsx`

- [ ] **Step 1: 创建 src/actions/settings.ts**

```typescript
"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";

export async function getConfig(key: string): Promise<string | null> {
  const config = await prisma.systemConfig.findUnique({ where: { key } });
  return config?.value ?? null;
}

export async function setConfig(key: string, value: string) {
  await requireAdmin();
  await prisma.systemConfig.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
  revalidatePath("/admin/settings");
}

export async function generateShareToken(): Promise<string> {
  await requireAdmin();

  const token = randomBytes(32).toString("hex");
  await prisma.shareToken.create({
    data: { token, isActive: true },
  });

  revalidatePath("/admin/settings");
  return token;
}

export async function revokeShareToken(tokenId: string) {
  await requireAdmin();
  await prisma.shareToken.update({
    where: { id: tokenId },
    data: { isActive: false },
  });
  revalidatePath("/admin/settings");
}
```

- [ ] **Step 2: 创建 src/app/(dashboard)/admin/settings/page.tsx**

```tsx
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { setConfig, getConfig, generateShareToken, revokeShareToken } from "@/actions/settings";

export default async function SettingsPage() {
  await requireAdmin();

  const [feishuWebhook, sessionDay, tokens] = await Promise.all([
    getConfig("feishu_webhook_url"),
    getConfig("session_day"),
    prisma.shareToken.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-cal text-3xl font-semibold text-charcoal">系统设置</h1>

      {/* Feishu Webhook */}
      <Card className="p-6 shadow-card">
        <h2 className="font-cal text-lg font-semibold text-charcoal">飞书通知</h2>
        <form
          action={async (formData: FormData) => {
            "use server";
            const url = formData.get("webhook") as string;
            await setConfig("feishu_webhook_url", url);
          }}
          className="mt-4 space-y-3"
        >
          <div className="space-y-1">
            <Label>Webhook URL</Label>
            <Input
              name="webhook"
              defaultValue={feishuWebhook || ""}
              placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/xxx"
            />
          </div>
          <Button type="submit" variant="outline">保存</Button>
        </form>
      </Card>

      {/* Session Day */}
      <Card className="p-6 shadow-card">
        <h2 className="font-cal text-lg font-semibold text-charcoal">组会时间</h2>
        <form
          action={async (formData: FormData) => {
            "use server";
            const day = formData.get("day") as string;
            await setConfig("session_day", day);
          }}
          className="mt-4 space-y-3"
        >
          <div className="space-y-1">
            <Label>每周组会日</Label>
            <select
              name="day"
              defaultValue={sessionDay || "5"}
              className="w-full rounded-md border border-input px-3 py-2 text-sm"
            >
              {["周一", "周二", "周三", "周四", "周五", "周六", "周日"].map(
                (d, i) => (
                  <option key={i} value={String(i + 1)}>{d}</option>
                )
              )}
            </select>
          </div>
          <Button type="submit" variant="outline">保存</Button>
        </form>
      </Card>

      {/* Share Tokens */}
      <Card className="p-6 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="font-cal text-lg font-semibold text-charcoal">访客链接</h2>
          <form action={async () => { "use server"; await generateShareToken(); }}>
            <Button type="submit" variant="outline" size="sm">生成新链接</Button>
          </form>
        </div>
        <div className="mt-4 space-y-2">
          {tokens.map((t) => (
            <div key={t.id} className="flex items-center justify-between rounded-lg bg-light-gray p-3">
              <code className="text-xs text-charcoal">
                {process.env.NEXT_PUBLIC_APP_URL}/share/{t.token}
              </code>
              <div className="flex items-center gap-2">
                <Badge variant={t.isActive ? "default" : "secondary"}>
                  {t.isActive ? "有效" : "已失效"}
                </Badge>
                {t.isActive && (
                  <form action={async () => { "use server"; await revokeShareToken(t.id); }}>
                    <Button type="submit" variant="ghost" size="sm">废弃</Button>
                  </form>
                )}
              </div>
            </div>
          ))}
          {tokens.length === 0 && (
            <p className="text-sm text-mid-gray">暂无分享链接</p>
          )}
        </div>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: 创建 src/app/share/[token]/page.tsx**

```tsx
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const shareToken = await prisma.shareToken.findFirst({
    where: { token, isActive: true },
  });
  if (!shareToken) notFound();

  const sessions = await prisma.session.findMany({
    include: {
      presentations: {
        include: {
          presenter: { select: { name: true } },
          paper: { select: { title: true, authors: true, venue: true, year: true, tags: true } },
        },
        orderBy: { order: "asc" },
      },
    },
    orderBy: { date: "desc" },
    take: 20,
  });

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="font-cal text-3xl font-semibold text-charcoal">
        论文汇报记录
      </h1>
      <p className="mt-1 text-mid-gray">只读访客视图</p>

      <div className="mt-8 space-y-4">
        {sessions.map((session) => (
          <Card key={session.id} className="p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="font-cal text-lg font-semibold text-charcoal">
                第 {session.weekNumber} 周
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-sm text-mid-gray">
                  {new Date(session.date).toLocaleDateString("zh-CN")}
                </span>
                <Badge variant={session.status === "COMPLETED" ? "secondary" : "outline"}>
                  {session.status === "COMPLETED" ? "已完成" : "待进行"}
                </Badge>
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {session.presentations.map((p) => (
                <div key={p.id} className="rounded-lg bg-light-gray p-3">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium text-charcoal">{p.presenter.name}</span>
                    <span className="text-mid-gray">·</span>
                    <span className="text-mid-gray">
                      {p.paper?.title || "未选择论文"}
                    </span>
                  </div>
                  {p.paper && (
                    <p className="mt-1 text-xs text-mid-gray">
                      {p.paper.authors}
                      {p.paper.venue && ` · ${p.paper.venue}`}
                      {p.paper.year && ` · ${p.paper.year}`}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add system settings, share token management, and guest view"
```

---

### Task 16: 飞书通知与定时任务

**Files:**
- Create: `src/lib/feishu.ts`
- Create: `cron/index.ts`

- [ ] **Step 1: 创建 src/lib/feishu.ts**

```typescript
export async function sendFeishuMessage(
  webhookUrl: string,
  title: string,
  content: string
) {
  const body = {
    msg_type: "interactive",
    card: {
      header: {
        title: { tag: "plain_text", content: title },
        template: "blue",
      },
      elements: [
        {
          tag: "markdown",
          content,
        },
      ],
    },
  };

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    console.error("Feishu webhook failed:", await res.text());
  }
}
```

- [ ] **Step 2: 创建 cron/index.ts**

```typescript
import cron from "node-cron";
import { PrismaClient } from "@prisma/client";
import { sendFeishuMessage } from "../src/lib/feishu";

const prisma = new PrismaClient();

async function getFeishuWebhookUrl(): Promise<string | null> {
  const config = await prisma.systemConfig.findUnique({
    where: { key: "feishu_webhook_url" },
  });
  return config?.value || process.env.FEISHU_WEBHOOK_URL || null;
}

async function checkReminders() {
  const webhookUrl = await getFeishuWebhookUrl();
  if (!webhookUrl) return;

  const now = new Date();
  const upcomingSessions = await prisma.session.findMany({
    where: { status: "SCHEDULED" },
    include: {
      presentations: {
        include: {
          presenter: { select: { name: true } },
          paper: { select: { title: true } },
        },
      },
    },
  });

  for (const session of upcomingSessions) {
    const sessionDate = new Date(session.date);
    const hoursUntil = (sessionDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    // 24-hour reminder
    if (hoursUntil > 22 && hoursUntil <= 26) {
      const needsReminder = session.presentations.filter((p) => !p.pptPath);
      if (needsReminder.length > 0) {
        const names = needsReminder.map((p) => p.presenter.name).join("、");
        const content = `**提醒**：距离组会还有约24小时\n\n` +
          `📅 ${sessionDate.toLocaleDateString("zh-CN")}\n\n` +
          `以下同学尚未上传 PPT：${names}\n\n` +
          `请尽快准备并上传汇报材料。`;
        await sendFeishuMessage(webhookUrl, "📋 组会提醒", content);
      }
    }

    // 2-hour urgent reminder
    if (hoursUntil > 1 && hoursUntil <= 3) {
      const needsReminder = session.presentations.filter((p) => !p.pptPath);
      if (needsReminder.length > 0) {
        const names = needsReminder.map((p) => p.presenter.name).join("、");
        const content = `**紧急提醒**：距离组会还有约2小时！\n\n` +
          `📅 ${sessionDate.toLocaleDateString("zh-CN")}\n\n` +
          `⚠️ 以下同学仍未上传 PPT：${names}\n\n` +
          `请立即上传！`;
        await sendFeishuMessage(webhookUrl, "🚨 组会紧急提醒", content);
      }
    }
  }
}

// Install node-cron first: npm install node-cron @types/node-cron
// Run every hour
cron.schedule("0 * * * *", async () => {
  console.log(`[${new Date().toISOString()}] Running reminder check...`);
  try {
    await checkReminders();
  } catch (e) {
    console.error("Reminder check failed:", e);
  }
});

console.log("Cron service started. Running reminder checks every hour.");
```

- [ ] **Step 3: 安装 node-cron**

```bash
npm install node-cron
npm install -D @types/node-cron
```

- [ ] **Step 4: 在 package.json 中添加 cron 启动脚本**

在 `package.json` 的 `scripts` 中添加：

```json
"cron": "tsx cron/index.ts"
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add Feishu webhook notifications and cron reminder service"
```

---

## Phase 7: 部署配置

### Task 17: Docker 与 CI/CD

**Files:**
- Create: `Dockerfile`
- Create: `docker-compose.yml`
- Create: `.gitlab-ci.yml`
- Create: `.dockerignore`

- [ ] **Step 1: 创建 .dockerignore**

```
node_modules
.next
data
.env
.git
```

- [ ] **Step 2: 创建 Dockerfile**

```dockerfile
FROM node:20-alpine AS base

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/cron ./cron
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

RUN mkdir -p /data/db /data/uploads && chown -R nextjs:nodejs /data

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
```

- [ ] **Step 3: 更新 next.config.ts 添加 standalone 输出**

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
```

- [ ] **Step 4: 创建 docker-compose.yml**

```yaml
services:
  app:
    build: .
    ports:
      - "3000:3000"
    volumes:
      - ./data:/data
    environment:
      - DATABASE_URL=file:/data/db/paper-presentation.db
      - SESSION_SECRET=${SESSION_SECRET}
      - SEMANTIC_SCHOLAR_API_KEY=${SEMANTIC_SCHOLAR_API_KEY}
      - FEISHU_WEBHOOK_URL=${FEISHU_WEBHOOK_URL}
      - NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL:-http://localhost:3000}
    restart: unless-stopped

  grobid:
    image: lfoppiano/grobid:0.8.1
    ports:
      - "8070:8070"
    restart: unless-stopped
    profiles:
      - full

  cron:
    build: .
    command: node -e "require('./cron/index.ts')"
    volumes:
      - ./data:/data
    environment:
      - DATABASE_URL=file:/data/db/paper-presentation.db
      - FEISHU_WEBHOOK_URL=${FEISHU_WEBHOOK_URL}
    restart: unless-stopped
```

- [ ] **Step 5: 创建 .gitlab-ci.yml**

```yaml
stages:
  - build
  - deploy

variables:
  IMAGE_TAG: $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA

build:
  stage: build
  tags:
    - docker
  script:
    - docker build -t $IMAGE_TAG -t $CI_REGISTRY_IMAGE:latest .
    - docker push $IMAGE_TAG
    - docker push $CI_REGISTRY_IMAGE:latest
  only:
    - main

deploy:
  stage: deploy
  tags:
    - docker
  script:
    - ssh deploy@$DEPLOY_HOST "cd /opt/paper-presentation && docker compose pull && docker compose up -d && docker compose exec app npx prisma migrate deploy"
  only:
    - main
  environment:
    name: production
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add Dockerfile, docker-compose, and GitLab CI/CD configuration"
```

---

## Phase 8: 最终验证

### Task 18: 端到端验证

- [ ] **Step 1: 启动开发服务器并完整测试**

```bash
npm run dev
```

测试清单：

1. 访问 /login → 使用 admin@lab.local / admin123 登录
2. 仪表盘显示统计卡片
3. 进入 /admin/members → 添加 2-3 个测试成员
4. 进入 /papers → 点击添加论文 → 手动填写一篇论文 → 入池成功
5. 再次添加相同标题的论文 → 应提示查重
6. 进入 /sessions → 创建一个组会 → 分配汇报人 → 选择论文
7. 进入 /schedule → 拖拽调整排班顺序 → 保存
8. 进入 /stats → 查看统计数据
9. 进入 /admin/settings → 生成分享链接 → 用新窗口打开访客链接验证只读
10. 进入 /members/[id] → 查看个人档案

- [ ] **Step 2: 修复发现的问题**

根据测试结果修复 bug。

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "fix: address issues found during end-to-end testing"
```
