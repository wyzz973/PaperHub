# 实验室论文汇报管理系统 - 设计文档

> 日期：2026-04-12
> 状态：待审核

## 1. 项目背景

实验室每周举行组会，每次需要汇报两篇论文。默认由一人汇报两篇，也可以两人各汇报一篇。需要一个管理平台来：

- 管理论文池（收集、筛选、认领）
- 管理排班轮次（默认顺序 + 灵活协商调整）
- 防止重复汇报（查重）
- 管理汇报 PPT/PDF 文件
- 记录汇报历史，形成个人学习轨迹

**用户规模**：5-10 人
**部署环境**：实验室内网服务器，通过 GitLab CI/CD + Docker Compose 部署

---

## 2. 技术栈

| 层面 | 选择 | 理由 |
|------|------|------|
| 框架 | Next.js 15 (App Router) | 全栈一体，部署简单 |
| 数据库 | SQLite + Prisma ORM | 零运维，5-10 人足够，WAL 模式支持并发读 |
| 认证 | iron-session | 轻量 cookie session，内网适用 |
| UI | shadcn/ui + Tailwind CSS | 可定制，与 App Router 兼容好 |
| 拖拽 | @dnd-kit | 轻量，React 18 支持好 |
| 文件存储 | 本地磁盘 `/data/uploads/` | 内网服务器直接存储 |
| 定时任务 | node-cron 独立进程 | Next.js 不适合跑 cron，PM2/Docker 管理 |
| 通知 | 飞书自定义机器人 Webhook | POST JSON 即可，支持富文本卡片 |
| PDF 元数据解析 | Semantic Scholar API（首选）+ GROBID Docker（备选） | 在线优先，离线兜底 |
| 查重 | DOI 精确 + 标题归一化 + 模糊匹配 | 三级策略，兼顾准确与召回 |
| 部署 | GitLab CI/CD + Docker Compose | 内网 GitLab 已有，自动化部署 |
| 进程管理 | PM2 或 Docker | 管理 Next.js 主进程 + cron 进程 |

---

## 3. 数据模型

### 3.1 User（用户）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| name | String | 姓名 |
| email | String (unique) | 邮箱，用于登录 |
| password | String | 哈希密码 |
| role | Enum: ADMIN, MEMBER, GUEST | 角色 |
| status | Enum: ACTIVE, GRADUATED, ON_LEAVE | 在读状态 |
| joinedAt | DateTime | 加入时间 |
| avatarUrl | String? | 头像（可选） |
| createdAt | DateTime | 创建时间 |

### 3.2 Paper（论文 / 论文池）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| title | String | 论文标题 |
| authors | String | 作者列表 |
| doi | String? | DOI，用于精确查重 |
| arxivId | String? | arXiv ID |
| venue | String? | 会议/期刊名（如 CVPR、MICCAI） |
| year | Int? | 发表年份 |
| abstract | String? | 摘要 |
| tags | String | JSON 数组，如 ["CV", "医学影像"] |
| poolStatus | Enum: PENDING, RECOMMENDED, CLAIMED, PRESENTED | 论文池状态 |
| pdfPath | String? | 论文 PDF 文件路径 |
| addedById | String (FK → User) | 添加人 |
| createdAt | DateTime | 入池时间 |

### 3.3 Session（组会）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| date | DateTime | 组会日期 |
| weekNumber | Int | 第几周 |
| status | Enum: SCHEDULED, COMPLETED | 组会状态 |
| createdAt | DateTime | 创建时间 |

### 3.4 Presentation（汇报记录）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| sessionId | String (FK → Session) | 所属组会 |
| paperId | String (FK → Paper) | 汇报的论文 |
| presenterId | String (FK → User) | 汇报人 |
| pptPath | String? | PPT/PDF 演示文件路径 |
| note | String? | 一句话汇报备注 |
| order | Int | 本次组会第几篇（1 或 2） |
| createdAt | DateTime | 创建时间 |

### 3.5 RotationOrder（默认排班顺序）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| userId | String (FK → User) | 成员 |
| order | Int | 默认排序位置 |
| isActive | Boolean | 是否参与轮次（毕业/休学时设 false） |

### 3.6 ShareToken（访客分享）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (cuid) | 主键 |
| token | String (unique) | 分享链接 token |
| isActive | Boolean | 是否有效 |
| createdAt | DateTime | 创建时间 |

### 关系总结

- User 1:N Paper（一个用户可添加多篇论文）
- User 1:N Presentation（一个用户可有多次汇报）
- Session 1:2 Presentation（每次组会两篇汇报）
- Paper 1:N Presentation（同一篇论文理论上只汇报一次，但模型上不做硬限制）
- User 1:1 RotationOrder（每个活跃成员一个排班位置）

---

## 4. 核心功能流程

### 4.1 论文池流程

```
任何成员添加论文 → 查重检测 → 通过 → 入池（PENDING）
                      │                    │
                      ▼                    ▼
                 发现重复 →           管理员可标记
                 提示用户            RECOMMENDED
                                        │
                                        ▼
              汇报人从池中选论文 → CLAIMED
                                        │
                                        ▼
                 组会汇报完成 → PRESENTED
```

**论文入池方式（三种）：**

1. **上传 PDF**：调 Semantic Scholar API 用标题/DOI 查元数据，自动填充，用户确认后入池
2. **手动填写**：直接填标题、作者、来源等字段
3. **粘贴 DOI / arXiv ID**：直接调 API 拉取完整信息

**查重三级策略：**

1. **DOI 精确匹配**：最可靠，优先级最高
2. **标题归一化精确匹配**：去除大小写、标点、多余空格后比对
3. **标题模糊匹配**：相似度 ≥ 0.85 时提示"疑似重复"，由用户确认是否继续

### 4.2 排班与组会流程

**默认排班**：系统按 RotationOrder 自动生成下周组会的默认汇报人。

**灵活调整**：

- **换人**：A 和 B 协商互换，在界面上确认即可
- **拆分**：A 不想讲两篇，和 C 各讲一篇，Session 的两个 Presentation 指向不同 presenter
- **顺延**：A 请假，跳到下一位，A 排到后面补上
- **调整不影响基准轮次**：RotationOrder 是"建议"，Presentation 是"实际"

**组会生命周期**：

1. 系统自动创建下周 Session（SCHEDULED），分配默认汇报人
2. 汇报人可调整分配、从论文池选论文、上传 PPT
3. 组会结束后标记 COMPLETED，论文状态变为 PRESENTED

### 4.3 文件上传流程

```
用户选择文件（PDF/PPT, ≤50MB）
        │
        ▼
Route Handler 接收 → 存入 /data/uploads/{year}/{month}/{uuid}-{filename}
        │
        ▼
如果是论文 PDF → Semantic Scholar API 查元数据
        │                    │
        ▼                    ▼
  解析成功：自动填充     网络不可用：尝试 GROBID
  标题/作者/来源/年份          │
        │                    ▼
        │              GROBID 也失败：提示手动填写
        ▼
     查重检测 → 通过则入池
```

**文件存储结构**：

```
/data/
├── db/
│   └── paper-presentation.db    # SQLite 数据库
└── uploads/
    └── {year}/
        └── {month}/
            ├── {uuid}-paper.pdf      # 论文 PDF
            └── {uuid}-slides.pptx    # 汇报 PPT
```

### 4.4 提醒流程

node-cron 定时任务每日运行：

- **距组会 24 小时 & 未上传 PPT** → 飞书第一次提醒
- **距组会 2 小时 & 仍未上传** → 飞书第二次提醒（升级语气）

飞书消息内容（富文本卡片）：本周汇报人、待汇报论文、上传链接。

### 4.5 PDF 元数据解析流程

**优先级**：

1. **Semantic Scholar API**（首选）：先用 pdf-parse（基于 pdf.js）从 PDF 首页提取文本，取首行作为候选标题，然后调 Semantic Scholar API 按标题搜索，返回标题、作者、会议/期刊、年份、摘要。如果 PDF 中包含 DOI，直接用 DOI 精确查询。
2. **GROBID Docker 微服务**（备选）：网络不可用时调用本地 GROBID REST API 解析 PDF，GROBID 能直接从 PDF 结构化提取完整元数据，无需额外步骤。
3. **手动填写**（兜底）：以上均失败时，用户手动输入

---

## 5. 页面结构

| 页面 | 路径 | 说明 |
|------|------|------|
| 登录页 | `/login` | 用户名 + 密码 |
| 仪表盘 | `/` | 本周组会信息、近期排班、快捷操作 |
| 论文池 | `/papers` | 论文列表，支持标签筛选、搜索、状态过滤 |
| 添加论文 | `/papers/new` | 上传 PDF / 手动填写 / 粘贴 DOI |
| 论文详情 | `/papers/[id]` | 元数据、汇报记录、PDF 预览 |
| 组会列表 | `/sessions` | 按时间线展示历次组会 |
| 组会详情 | `/sessions/[id]` | 本次两篇论文、PPT 下载、汇报备注 |
| 排班管理 | `/schedule` | 轮次顺序、拖拽调整、未来排班预览 |
| 个人档案 | `/members/[id]` | 该成员所有汇报历史、文件、标签分布 |
| 成员管理 | `/admin/members` | 增删成员、修改角色/状态 |
| 统计面板 | `/stats` | 论文来源分布、成员汇报频次、标签分布 |
| 系统设置 | `/admin/settings` | 飞书 Webhook、组会时间、分享链接管理 |

---

## 6. 权限矩阵

| 操作 | ADMIN | MEMBER | GUEST（访客链接） |
|------|-------|--------|------------------|
| 查看论文池/组会/统计 | ✅ | ✅ | ✅ |
| 查看个人档案 | 全部人 | 全部人 | 全部人 |
| 添加论文到池 | ✅ | ✅ | ❌ |
| 认领/汇报论文 | ✅ | ✅ | ❌ |
| 上传 PPT/PDF | ✅ | ✅ | ❌ |
| 写汇报备注 | ✅ | 仅自己的 | ❌ |
| 标记论文"推荐汇报" | ✅ | ❌ | ❌ |
| 调整排班 | ✅ | 仅涉及自己的换人 | ❌ |
| 管理成员/角色 | ✅ | ❌ | ❌ |
| 系统设置 | ✅ | ❌ | ❌ |

**访客模式实现**：管理员在系统设置中生成分享链接 `http://server:3000/share/{token}`，访客通过链接访问，无需登录，服务端校验 token 后展示只读视图。管理员可随时废弃/重新生成 token。

---

## 7. 部署方案

### GitLab CI/CD + Docker Compose

```yaml
# .gitlab-ci.yml
stages:
  - build
  - deploy

build:
  stage: build
  script:
    - docker build -t $CI_REGISTRY_IMAGE:$CI_COMMIT_SHA .
    - docker push $CI_REGISTRY_IMAGE:$CI_COMMIT_SHA

deploy:
  stage: deploy
  script:
    - ssh deploy@server "cd /opt/paper-presentation && docker compose pull && docker compose up -d"
  only:
    - main
```

### Docker Compose

```yaml
services:
  app:
    image: ${CI_REGISTRY_IMAGE}:latest
    ports: ["3000:3000"]
    volumes:
      - ./data:/data
    environment:
      - DATABASE_URL=file:/data/db/paper-presentation.db
      - SEMANTIC_SCHOLAR_API_KEY=${SEMANTIC_SCHOLAR_API_KEY}
      - FEISHU_WEBHOOK_URL=${FEISHU_WEBHOOK_URL}
    restart: unless-stopped

  grobid:
    image: lfoppiano/grobid:0.8.1
    ports: ["8070:8070"]
    restart: unless-stopped

  cron:
    image: ${CI_REGISTRY_IMAGE}:latest
    command: node cron.js
    volumes:
      - ./data:/data
    environment:
      - DATABASE_URL=file:/data/db/paper-presentation.db
      - FEISHU_WEBHOOK_URL=${FEISHU_WEBHOOK_URL}
    restart: unless-stopped
```

### 备份策略

- 每日凌晨 cron job 备份 SQLite 数据库 + uploads 目录
- 备份前执行 `PRAGMA wal_checkpoint` 确保 WAL 数据写入主文件
- 保留最近 30 天备份

### 首次部署

```bash
git clone <repo>
cp .env.example .env     # 填写飞书 Webhook URL、API Key 等
docker compose up -d      # 启动所有服务
# 访问 http://server:3000，首次启动自动引导创建管理员账号
```

---

## 8. 第三方依赖清单

| 依赖 | 用途 | 是否必须 |
|------|------|---------|
| Semantic Scholar API | 论文元数据查询 | 是（首选） |
| GROBID Docker | PDF 元数据解析 | 否（备选） |
| 飞书自定义机器人 | 提醒通知 | 是 |
| GitLab Container Registry | Docker 镜像托管 | 是 |
