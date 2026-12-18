export type DateRangePreset =
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'last_6_months'
  | 'this_year'
  | 'custom';

export interface ResolvedDateRange {
  startDate: Date;
  endDate: Date;
  prevStartDate: Date;
  prevEndDate: Date;
  label: string;
}

export function resolveDateRange(
  range: DateRangePreset,
  customStart?: Date,
  customEnd?: Date,
  now: Date = new Date(),
): ResolvedDateRange {
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  switch (range) {
    case 'this_week': {
      const dayOfWeek = now.getDay(); // 0 = Sun
      const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday, 0, 0, 0, 0);
      const prevEndDate = new Date(startDate.getTime() - 1);
      const prevStartDate = new Date(prevEndDate.getFullYear(), prevEndDate.getMonth(), prevEndDate.getDate() - 6, 0, 0, 0, 0);
      return { startDate, endDate: endOfToday, prevStartDate, prevEndDate, label: 'This Week' };
    }
    case 'last_month': {
      const startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      const endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      const prevStartDate = new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0);
      const prevEndDate = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59, 999);
      return { startDate, endDate, prevStartDate, prevEndDate, label: 'Last Month' };
    }
    case 'last_3_months': {
      const startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0);
      const prevEndDate = new Date(startDate.getTime() - 1);
      const prevStartDate = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
      return { startDate, endDate: endOfToday, prevStartDate, prevEndDate, label: 'Last 3 Months' };
    }
    case 'last_6_months': {
      const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
      const prevEndDate = new Date(startDate.getTime() - 1);
      const prevStartDate = new Date(now.getFullYear(), now.getMonth() - 11, 1, 0, 0, 0, 0);
      return { startDate, endDate: endOfToday, prevStartDate, prevEndDate, label: 'Last 6 Months' };
    }
    case 'this_year': {
      const startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      const prevStartDate = new Date(now.getFullYear() - 1, 0, 1, 0, 0, 0, 0);
      const prevEndDate = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59, 999);
      return { startDate, endDate: endOfToday, prevStartDate, prevEndDate, label: `Year ${now.getFullYear()}` };
    }
    case 'custom': {
      const start = customStart ? new Date(customStart) : new Date(now.getFullYear(), now.getMonth(), 1);
      start.setHours(0, 0, 0, 0);
      const end = customEnd ? new Date(customEnd) : endOfToday;
      end.setHours(23, 59, 59, 999);
      const durationMs = Math.max(24 * 60 * 60 * 1000, end.getTime() - start.getTime());
      const prevEndDate = new Date(start.getTime() - 1);
      const prevStartDate = new Date(prevEndDate.getTime() - durationMs);
      return { startDate: start, endDate: end, prevStartDate, prevEndDate, label: 'Custom Range' };
    }
    case 'this_month':
    default: {
      const startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      const prevStartDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      const prevEndDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      return { startDate, endDate: endOfToday, prevStartDate, prevEndDate, label: 'This Month' };
    }
  }
}
