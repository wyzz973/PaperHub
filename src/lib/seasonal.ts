/**
 * 特殊日期主题检测
 * 返回当前应该激活的节日主题（如果有的话）
 */

export type SeasonalTheme =
  | "spring-festival"  // 春节 (农历正月初一前后)
  | "mid-autumn"       // 中秋 (农历八月十五)
  | "april-fools"      // 愚人节 4/1
  | "new-year"         // 元旦/圣诞 12.20-1.5
  | "graduation"       // 毕业季 6-7月
  | "teachers-day"     // 教师节 9/10
  | null;

/**
 * 简化的农历关键日期表 (2025-2030)
 * 由于完整农历计算需要大型库，这里用查表法覆盖近几年
 * 格式: [月, 日] 表示公历日期
 */
const SPRING_FESTIVAL_DATES: Record<number, [number, number]> = {
  2025: [1, 29],
  2026: [2, 17],
  2027: [2, 6],
  2028: [1, 26],
  2029: [2, 13],
  2030: [2, 3],
};

const MID_AUTUMN_DATES: Record<number, [number, number]> = {
  2025: [10, 6],
  2026: [9, 25],
  2027: [9, 15],
  2028: [10, 3],
  2029: [9, 22],
  2030: [9, 12],
};

/** 判断日期是否在范围内 (包含前后 N 天) */
function isNearDate(
  now: Date,
  targetMonth: number,
  targetDay: number,
  rangeDays: number,
): boolean {
  const target = new Date(now.getFullYear(), targetMonth - 1, targetDay);
  const diff = Math.abs(now.getTime() - target.getTime());
  return diff <= rangeDays * 24 * 60 * 60 * 1000;
}

export function getSeasonalTheme(date?: Date): SeasonalTheme {
  const d = date ?? new Date();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const year = d.getFullYear();

  // 春节 (前后3天)
  const springDate = SPRING_FESTIVAL_DATES[year];
  if (springDate && isNearDate(d, springDate[0], springDate[1], 3)) {
    return "spring-festival";
  }

  // 中秋 (当天和前一天)
  const midAutumn = MID_AUTUMN_DATES[year];
  if (midAutumn && isNearDate(d, midAutumn[0], midAutumn[1], 1)) {
    return "mid-autumn";
  }

  // 愚人节 4/1
  if (month === 4 && day === 1) {
    return "april-fools";
  }

  // 教师节 9/10
  if (month === 9 && day === 10) {
    return "teachers-day";
  }

  // 元旦/圣诞 12.20 - 1.5
  if ((month === 12 && day >= 20) || (month === 1 && day <= 5)) {
    return "new-year";
  }

  // 毕业季 6.15 - 7.15
  if ((month === 6 && day >= 15) || (month === 7 && day <= 15)) {
    return "graduation";
  }

  return null;
}
