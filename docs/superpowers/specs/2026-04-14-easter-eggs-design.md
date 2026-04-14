# Easter Eggs 彩蛋系统设计

## 概述

为论文汇报管理系统添加 4 个彩蛋功能，增加趣味性和用户粘性。

## 模块 1: 每日论文运势

**位置**: 仪表盘页面统计卡片下方

**设计**: 参考「程序员老黄历」开源项目的 宜/忌 黄历格式，内容改为学术研究主题。

- 使用 Mulberry32 PRNG，以 `YYYYMMDD + userId` 作为 seed，同一用户同一天结果固定
- 运势等级: 大吉/中吉/小吉/凶/大凶（权重 20/30/25/20/5）
- 每日随机 2-3 宜 + 2-3 忌 + 1 条建议
- 内容池: 30+ 学术活动（投稿、读论文、跑实验、摸鱼等）
- UI: 可折叠卡片，点击展开详情，有翻牌动画

## 模块 2: 搜索彩蛋

**位置**: 论文池搜索框

**设计**: 客户端拦截特定关键词，触发有趣的视觉效果。

触发词列表:
- `P=NP` → 弹窗 "恭喜你解决了千禧年难题！"
- `秃头`/`脱发` → 头发飘落动画
- `延毕` → 加载条到 99% 无限重启
- `导师` → 结果上叠加 "需要修改" 印章
- `科研狗` → 像素小狗走过页面底部
- `coffee` → "咖啡是科研的第一生产力"
- `42` → "Life, the Universe and Everything"
- `LaTeX` → 全页字体变 Comic Sans

效果通过 `pointer-events: none` 浮层展示，不阻断正常搜索。

## 模块 3: 特殊日期主题

**位置**: 根布局，全局浮层

**设计**: 根据日期自动切换主题装饰。

日期列表:
- 春节（农历）: CSS 烟花 + 红金色调
- 中秋（农历）: 月亮装饰
- 4/1 愚人节: 页面微倾斜
- 元旦/圣诞 12.25-1.1: CSS 飘雪
- 毕业季 6-7月: 学士帽图标

使用 `lunar-javascript` 处理农历日期。`<Suspense>` 懒加载装饰组件，非节日零开销。

## 模块 4: 隐藏成就系统

**位置**: 个人档案页 + 全局 Toast

**设计**: 用户触发特定条件后解锁隐藏徽章。

成就列表:
| 成就 | 条件 | 图标 |
|---|---|---|
| 破冰者 | 添加第 1 篇论文 | 🧊 |
| 文献达人 | 添加 10 篇论文 | 📚 |
| 夜猫子 | 凌晨 2-5 点有操作 | 🦉 |
| 连续汇报王 | 连续 3 次汇报 | 🔥 |
| 全能选手 | 涉及 5+ 研究方向 | 🌟 |
| DOI 侦探 | 通过 DOI 添加 5 篇 | 🔍 |
| 全流程达人 | 添加论文+汇报+上传PPT | 🏆 |
| 元老 | 汇报次数最多 | 👑 |

数据模型: `Achievement`（定义）+ `UserAchievement`（解锁记录）
检测时机: 在 server action 结尾调用 `checkAchievements()`
通知: Sonner toast 弹出

## 技术方案

**新依赖**: `canvas-confetti`（撒花效果）

**新文件**:
- `src/lib/fortune.ts` - 运势生成
- `src/lib/easter-eggs.ts` - 搜索彩蛋定义
- `src/lib/seasonal.ts` - 节日检测
- `src/lib/achievements.ts` - 成就检测
- `src/components/fortune-card.tsx` - 运势卡片
- `src/components/search-easter-egg.tsx` - 搜索效果浮层
- `src/components/seasonal-overlay.tsx` - 节日装饰
- `src/components/achievement-badges.tsx` - 成就墙

**修改文件**:
- `prisma/schema.prisma` - 添加成就模型
- `src/app/(dashboard)/page.tsx` - 加运势卡片
- `src/app/(dashboard)/papers/page.tsx` - 搜索彩蛋
- `src/app/(dashboard)/members/[id]/page.tsx` - 成就墙
- `src/app/layout.tsx` - 节日浮层
