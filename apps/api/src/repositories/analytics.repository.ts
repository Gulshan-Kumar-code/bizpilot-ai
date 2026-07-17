import { prisma } from "../lib/prisma";

interface DayAggregate {
  revenue: number;
  orderCount: number;
  newCustomerCount: number;
  avgOrderValue: number;
}

export const analyticsRepository = {
  // Computes real numbers for one calendar day directly from the source
  // tables. Orders with status CANCELLED are excluded from revenue —
  // a cancelled order was never actually fulfilled.
  async computeForDay(businessId: string, dayStart: Date, dayEnd: Date): Promise<DayAggregate> {
    const orders = await prisma.order.findMany({
      where: {
        businessId,
        createdAt: { gte: dayStart, lt: dayEnd },
        status: { not: "CANCELLED" },
      },
      select: { total: true },
    });

    const revenue = orders.reduce((sum, o) => sum + Number(o.total), 0);
    const orderCount = orders.length;
    const avgOrderValue = orderCount > 0 ? revenue / orderCount : 0;

    const newCustomerCount = await prisma.customer.count({
      where: { businessId, createdAt: { gte: dayStart, lt: dayEnd } },
    });

    return { revenue, orderCount, newCustomerCount, avgOrderValue };
  },

  upsertDay(businessId: string, date: Date, data: DayAggregate) {
    return prisma.dailyBusinessMetric.upsert({
      where: { businessId_date: { businessId, date } },
      update: {
        revenue: data.revenue.toFixed(2),
        orderCount: data.orderCount,
        newCustomerCount: data.newCustomerCount,
        avgOrderValue: data.avgOrderValue.toFixed(2),
      },
      create: {
        businessId,
        date,
        revenue: data.revenue.toFixed(2),
        orderCount: data.orderCount,
        newCustomerCount: data.newCustomerCount,
        avgOrderValue: data.avgOrderValue.toFixed(2),
      },
    });
  },

  listRange(businessId: string, start: Date, end: Date) {
    return prisma.dailyBusinessMetric.findMany({
      where: { businessId, date: { gte: start, lte: end } },
      orderBy: { date: "asc" },
    });
  },

  // Returning-customer rate over a window: customers with 2+ orders in the
  // window, divided by all customers who ordered at all in the window.
  async returningCustomerRate(businessId: string, start: Date, end: Date): Promise<number> {
    const grouped = await prisma.order.groupBy({
      by: ["customerId"],
      where: { businessId, createdAt: { gte: start, lte: end }, status: { not: "CANCELLED" } },
      _count: { id: true },
    });
    if (grouped.length === 0) return 0;
    const returning = grouped.filter((g) => g._count.id > 1).length;
    return returning / grouped.length;
  },
};
