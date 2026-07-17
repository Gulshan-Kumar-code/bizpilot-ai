import { analyticsRepository } from "../repositories/analytics.repository";
import { ValidationError } from "../utils/errors";

const RANGE_DAYS: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90 };

function startOfUTCDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function addDays(d: Date, days: number): Date {
  const copy = new Date(d);
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

export const analyticsService = {
  // Rolls up (computes + persists) a single business day. Safe to call
  // repeatedly — upsert means re-running for the same day just corrects
  // the numbers rather than duplicating a row. This is what the nightly
  // BullMQ job calls for "yesterday", for every business.
  async rollupDay(businessId: string, date: Date) {
    const dayStart = startOfUTCDay(date);
    const dayEnd = addDays(dayStart, 1);
    const data = await analyticsRepository.computeForDay(businessId, dayStart, dayEnd);
    return analyticsRepository.upsertDay(businessId, dayStart, data);
  },

  async getDashboard(businessId: string, range: string) {
    const days = RANGE_DAYS[range];
    if (!days) throw new ValidationError("range must be one of: 7d, 30d, 90d");

    const today = new Date();
    const todayStart = startOfUTCDay(today);
    const rangeStart = addDays(todayStart, -(days - 1));

    // Historical days (everything before today) come from the persisted
    // rollup table — cheap, indexed reads instead of scanning Order.
    // "Today" is always computed live since the day isn't over yet and
    // shouldn't be cached as final.
    const historicalEnd = addDays(todayStart, -1);
    let series = historicalEnd >= rangeStart ? await analyticsRepository.listRange(businessId, rangeStart, historicalEnd) : [];

    // Backfill: if the nightly job hasn't run yet (e.g. fresh local dev
    // environment with no worker running), lazily compute any missing days
    // on demand so the dashboard is still correct, just slightly slower on
    // first load. This makes analytics correct with or without the worker.
    const presentDates = new Set(series.map((s) => s.date.toISOString()));
    for (let d = rangeStart; d <= historicalEnd; d = addDays(d, 1)) {
      if (!presentDates.has(d.toISOString())) {
        const rolled = await analyticsService.rollupDay(businessId, d);
        series.push(rolled);
      }
    }
    series = series.sort((a, b) => a.date.getTime() - b.date.getTime());

    const todayData = await analyticsRepository.computeForDay(businessId, todayStart, addDays(todayStart, 1));

    const fullSeries = [
      ...series.map((s) => ({
        date: s.date.toISOString().slice(0, 10),
        revenue: Number(s.revenue),
        orderCount: s.orderCount,
        newCustomerCount: s.newCustomerCount,
        avgOrderValue: Number(s.avgOrderValue),
      })),
      {
        date: todayStart.toISOString().slice(0, 10),
        revenue: todayData.revenue,
        orderCount: todayData.orderCount,
        newCustomerCount: todayData.newCustomerCount,
        avgOrderValue: todayData.avgOrderValue,
      },
    ];

    const totalRevenue = fullSeries.reduce((s, d) => s + d.revenue, 0);
    const totalOrders = fullSeries.reduce((s, d) => s + d.orderCount, 0);
    const totalNewCustomers = fullSeries.reduce((s, d) => s + d.newCustomerCount, 0);
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Growth: compare this window's revenue to the equal-length window
    // immediately preceding it, so "30d" growth means vs the prior 30 days.
    const prevStart = addDays(rangeStart, -days);
    const prevEnd = addDays(rangeStart, -1);
    const prevSeries = await analyticsRepository.listRange(businessId, prevStart, prevEnd);
    const prevRevenue = prevSeries.reduce((s, d) => s + Number(d.revenue), 0);
    const revenueGrowthPct = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : null;

    const returningCustomerRate = await analyticsRepository.returningCustomerRate(
      businessId,
      rangeStart,
      addDays(todayStart, 1)
    );

    return {
      range,
      series: fullSeries,
      kpis: {
        totalRevenue,
        totalOrders,
        avgOrderValue,
        newCustomers: totalNewCustomers,
        revenueGrowthPct,
        returningCustomerRate,
      },
    };
  },
};
