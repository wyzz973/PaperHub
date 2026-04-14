/**
 * 每日论文运势生成器
 * 参考「程序员老黄历」(leizongmin/programmer-calendar) 的算法
 * 使用日期+用户ID作为seed，同一用户同一天运势固定
 */

// ========== PRNG ==========

/** 基于素数11117的确定性伪随机 (来自程序员老黄历) */
function random(daySeed: number, indexSeed: number): number {
  let n = daySeed % 11117;
  for (let i = 0; i < 100 + indexSeed; i++) {
    n = n * n;
    n = n % 11117;
  }
  return n;
}

/** 字符串→数字 hash */
function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** 日期→整数 YYYYMMDD */
function dateToSeed(d: Date): number {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

// ========== 内容池 ==========

interface Activity {
  name: string;
  good: string;
  bad: string;
}

const ACTIVITIES: Activity[] = [
  { name: "投稿顶会", good: "审稿人今天心情愉悦，对你的论文格外欣赏", bad: "可能遭遇 desk reject，建议再润色一遍" },
  { name: "精读论文", good: "今天阅读效率翻倍，一目十行还能记住", bad: "读着读着就睡着了，醒来发现口水糊了屏幕" },
  { name: "写 Related Work", good: "灵感如泉涌，引用信手拈来", bad: "会发现自己的 idea 早就有人做了" },
  { name: "跑实验", good: "实验结果完美复现，甚至超越 SOTA", bad: "GPU 又挂了，排队到下个月" },
  { name: "改论文", good: "一改即过，文字如有神助", bad: "越改越乱，不如推倒重写" },
  { name: "摸鱼充电", good: "适当休息有助于灵感产生，磨刀不误砍柴工", bad: "会被导师突击检查发现" },
  { name: "跟导师讨论进度", good: "导师今天心情不错，还请你喝了咖啡", bad: "你将获得一大堆新的修改意见" },
  { name: "看审稿意见", good: "审稿人给出建设性意见，修改方向明确", bad: "Reviewer 2 又在为难你了" },
  { name: "写代码", good: "零 bug 一次通过，代码如诗", bad: "你将陷入无尽的 debug 深渊" },
  { name: "整理文献库", good: "文献库井然有序，引用管理完美", bad: "发现 80% 的收藏都没读过" },
  { name: "回复审稿意见", good: "措辞恰到好处，审稿人连连点头", bad: "回复越写越像在和审稿人吵架" },
  { name: "做汇报 PPT", good: "图表清晰逻辑通顺，组会展示完美", bad: "动画效果调了一整天，内容还没写" },
  { name: "汇报论文", good: "口若悬河侃侃而谈，赢得阵阵掌声", bad: "导师的第一个问题就把你问住了" },
  { name: "申请基金", good: "评审专家对你的方向很感兴趣", bad: "预算砍了一半，课题还得做完" },
  { name: "和师兄讨论", good: "获得关键性突破，相见恨晚", bad: "师兄的建议让你更加迷茫了" },
  { name: "通宵赶 DDL", good: "肝到天亮效率极高，deadline 是第一生产力", bad: "第二天自己都看不懂写了什么" },
  { name: "写开题报告", good: "框架清晰方向明确，一气呵成", bad: "写完发现选题不可行" },
  { name: "重构代码", good: "代码质量提升三个等级，简洁优雅", bad: "原来能跑的代码跑不动了" },
  { name: "对比 SOTA", good: "你的方法完胜，图表漂亮得可以直接放论文", bad: "差距大到不想看" },
  { name: "学新框架", good: "上手飞快，事半功倍", bad: "版本不兼容，浪费一天" },
  { name: "画实验图表", good: "配色高级，审稿人看了都说好", bad: "matplotlib 又报错了" },
  { name: "写 Abstract", good: "言简意赅，提纲挈领", bad: "写了删删了写，300字磨了一天" },
  { name: "复现别人的论文", good: "一次成功，代码质量还不错", bad: "readme 写了 'easy to reproduce'，结果全是坑" },
  { name: "参加学术会议", good: "结识大佬，收获满满", bad: "全程在听天书" },
  { name: "给师弟答疑", good: "教学相长，自己也有新理解", bad: "师弟的问题比你想象的多得多" },
  { name: "清理实验数据", good: "数据整洁一目了然", bad: "不小心删了重要结果" },
  { name: "写毕业论文", good: "文如泉涌，日产万字", bad: "查重率爆表" },
  { name: "投稿期刊", good: "编辑秒送审，效率惊人", bad: "With editor 状态停了三个月" },
  { name: "debug 神经网络", good: "loss 终于下降了，曙光在前", bad: "改一个 bug 冒出三个新 bug" },
  { name: "准备答辩", good: "答辩委员会对你赞赏有加", bad: "PPT 第一页就有错别字" },
];

const TIPS: string[] = [
  "今天适合多喝水，少看 Related Work",
  "建议先摸 10 分钟鱼再开始工作",
  "今日幸运色：LaTeX 蓝 (#004080)",
  "建议把导师头像设为手机壁纸以获得好运",
  "今天不适合 git push --force",
  "科研不顺的时候，重启一下电脑和人生",
  "今日宜早睡，明天再肝也不迟",
  "多吃水果，reviewer 都会对你温柔一点",
  "适合听白噪音写论文",
  "记得备份代码，玄学也是学",
  "今日适合整理桌面，心情会变好",
  "建议用 dark mode 写论文，对眼睛好",
  "出门前记得保存文件",
  "今天的 idea 很棒，赶紧写下来",
  "建议和同学交流一下，灵感可能就来了",
  "咖啡是科研的第一生产力，建议来一杯",
  "今天可以大胆尝试新方法",
  "代码写不动就去散个步",
  "今天适合投稿，把论文发出去吧",
  "把难啃的任务留到精力最好的时候",
];

const LUCK_LEVELS = [
  { name: "大吉", stars: 5, color: "text-red-500" },
  { name: "中吉", stars: 4, color: "text-orange-500" },
  { name: "小吉", stars: 3, color: "text-yellow-500" },
  { name: "凶", stars: 2, color: "text-blue-500" },
  { name: "大凶", stars: 1, color: "text-purple-500" },
] as const;

// 运势等级权重 (大吉20% 中吉30% 小吉25% 凶20% 大凶5%)
const LUCK_WEIGHTS = [20, 50, 75, 95, 100];

// ========== Hitokoto 一言 API ==========

export interface Hitokoto {
  text: string;
  from: string;
  author: string;
}

/** 缓存：同一小时内不重复请求 */
let hitokotoCache: { data: Hitokoto; hour: number } | null = null;

/** 从一言 API 获取每日名言 (服务端调用，带缓存) */
export async function fetchHitokoto(): Promise<Hitokoto | null> {
  const currentHour = new Date().getHours();
  if (hitokotoCache && hitokotoCache.hour === currentHour) {
    return hitokotoCache.data;
  }

  try {
    // c=d 文学, c=i 诗词, c=k 哲学, c=l 抖机灵
    const res = await fetch(
      "https://v1.hitokoto.cn/?c=d&c=i&c=k&encode=json&min_length=5&max_length=50",
      { next: { revalidate: 3600 } }, // Next.js 缓存1小时
    );
    if (!res.ok) return null;
    const json = await res.json();
    const data: Hitokoto = {
      text: json.hitokoto ?? "",
      from: json.from ?? "",
      author: json.from_who ?? "",
    };
    hitokotoCache = { data, hour: currentHour };
    return data;
  } catch {
    return null;
  }
}

// ========== 生成逻辑 ==========

export interface Fortune {
  luck: (typeof LUCK_LEVELS)[number];
  goodList: { name: string; reason: string }[];
  badList: { name: string; reason: string }[];
  tip: string;
  drink: string;
  hitokoto: Hitokoto | null;
}

const DRINKS = [
  "美式咖啡", "拿铁", "绿茶", "红茶", "奶茶", "冰可乐",
  "柠檬水", "矿泉水", "热可可", "果汁", "豆浆", "酸奶",
];

export async function generateFortune(userId: string, date?: Date): Promise<Fortune> {
  const d = date ?? new Date();
  const daySeed = dateToSeed(d) + hashStr(userId);

  // 运势等级
  const luckRoll = random(daySeed, 8) % 100;
  let luckIdx = 0;
  for (let i = 0; i < LUCK_WEIGHTS.length; i++) {
    if (luckRoll < LUCK_WEIGHTS[i]) { luckIdx = i; break; }
  }

  // 宜/忌数量 (各2-3个)
  const numGood = (random(daySeed, 98) % 2) + 2;
  const numBad = (random(daySeed, 87) % 2) + 2;

  // 从活动池中确定性地选取
  const picked = pickItems(ACTIVITIES, numGood + numBad, daySeed);
  const goodList = picked.slice(0, numGood).map((a) => ({ name: a.name, reason: a.good }));
  const badList = picked.slice(numGood).map((a) => ({ name: a.name, reason: a.bad }));

  // 建议 (本地 fallback)
  const tipIdx = random(daySeed, 33) % TIPS.length;
  const drinkIdx = random(daySeed, 55) % DRINKS.length;

  // 从一言 API 获取每日名言
  const hitokoto = await fetchHitokoto();

  return {
    luck: LUCK_LEVELS[luckIdx],
    goodList,
    badList,
    tip: TIPS[tipIdx],
    drink: DRINKS[drinkIdx],
    hitokoto,
  };
}

/** 确定性地从数组中选 n 个不重复元素 */
function pickItems<T>(arr: T[], n: number, seed: number): T[] {
  const pool = [...arr];
  const result: T[] = [];
  for (let i = 0; i < n && pool.length > 0; i++) {
    const idx = random(seed, i + 40) % pool.length;
    result.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return result;
}
