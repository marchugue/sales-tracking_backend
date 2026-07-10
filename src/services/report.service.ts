import { HttpError } from "../utils/HttpError";
import { assertValidDate, daysInMonth, resolveDateRange, toBillingMonth } from "../utils/dateRange";
import { RevenueModel } from "../models/revenue.model";
import { CogsModel } from "../models/cogs.model";
import { UtilityModel } from "../models/utility.model";

interface PeriodQuery {
  period?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
}

async function computeGrossProfit(userId: string, startDate: string, endDate: string) {
  const [revenue, cogs] = await Promise.all([
    RevenueModel.sumInRange(userId, startDate, endDate),
    CogsModel.sumInRange(userId, startDate, endDate),
  ]);
  return { revenue, cogs, grossProfit: revenue - cogs };
}

// Service layer: composes Revenue/COGS/Utilities to produce cross-resource
// financial metrics. Does not own a table itself.
export const ReportService = {
  async grossProfit(userId: string, query: PeriodQuery) {
    const { startDate, endDate } = resolveDateRange(query);
    const { revenue, cogs, grossProfit } = await computeGrossProfit(userId, startDate, endDate);
    return { startDate, endDate, revenue, cogs, grossProfit };
  },

  async grossProfitMargin(userId: string, query: PeriodQuery) {
    const { startDate, endDate } = resolveDateRange(query);
    const { revenue, cogs, grossProfit } = await computeGrossProfit(userId, startDate, endDate);

    if (revenue === 0) {
      // Divide-by-zero handled explicitly rather than returning Infinity/NaN.
      return {
        startDate,
        endDate,
        revenue,
        cogs,
        grossProfit,
        gpmDecimal: null,
        gpmPercentage: null,
        message: "Revenue is zero for this period; gross profit margin is not defined.",
      };
    }

    const gpmDecimal = grossProfit / revenue;
    return { startDate, endDate, revenue, cogs, grossProfit, gpmDecimal, gpmPercentage: gpmDecimal * 100 };
  },

  // Break-even Point is always calculated for a single day (confirmed design
  // decision): that day's Revenue/COGS give the GPM, and that day's calendar
  // month gives the fixed-cost base.
  async breakEven(userId: string, query: { date?: string }) {
    if (!query.date) {
      throw new HttpError(400, "date is required (format: YYYY-MM-DD)");
    }
    const date = query.date;
    assertValidDate(date);

    const { revenue, cogs, grossProfit } = await computeGrossProfit(userId, date, date);

    if (revenue === 0) {
      throw new HttpError(400, `No revenue recorded for ${date}; cannot calculate break-even point.`);
    }
    if (grossProfit <= 0) {
      throw new HttpError(
        400,
        `Gross profit margin is zero or negative for ${date}; break-even point is not calculable.`
      );
    }

    const gpmDecimal = grossProfit / revenue;
    const billingMonth = toBillingMonth(date.slice(0, 7));
    const monthlyFixedCost = await UtilityModel.sumForMonth(userId, billingMonth);
    const numDays = daysInMonth(billingMonth);
    const dailyFixedCost = monthlyFixedCost / numDays;
    const breakEvenPoint = dailyFixedCost / gpmDecimal;

    return {
      date,
      revenue,
      cogs,
      grossProfit,
      gpmDecimal,
      gpmPercentage: gpmDecimal * 100,
      monthlyFixedCost,
      daysInMonth: numDays,
      dailyFixedCost,
      breakEvenPoint,
    };
  },
};
