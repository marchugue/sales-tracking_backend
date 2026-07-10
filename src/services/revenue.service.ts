import { HttpError } from "../utils/HttpError";
import { assertValidDate, resolveDateRange } from "../utils/dateRange";
import { RevenueModel, RevenueRecord } from "../models/revenue.model";

interface RevenueBody {
  date?: unknown;
  totalSales?: unknown;
}

interface ListQuery {
  date?: string;
  startDate?: string;
  endDate?: string;
  page?: string;
  limit?: string;
}

function toApi(row: RevenueRecord) {
  return {
    id: row.id,
    date: row.date,
    totalSales: Number(row.total_sales),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertValidTotalSales(totalSales: unknown) {
  if (totalSales === undefined || totalSales === null || totalSales === "") {
    throw new HttpError(400, "totalSales is required");
  }
  const n = Number(totalSales);
  if (!Number.isFinite(n) || n <= 0) {
    throw new HttpError(400, "totalSales must be a number greater than 0");
  }
}

// Service layer: business logic + orchestration. No direct DB or HTTP access.
export const RevenueService = {
  async create(userId: string, body: RevenueBody) {
    if (body.date === undefined || body.date === null || body.date === "") {
      throw new HttpError(400, "date is required");
    }
    const date = String(body.date);
    assertValidDate(date);
    assertValidTotalSales(body.totalSales);

    const existing = await RevenueModel.findByUserAndDate(userId, date);
    if (existing) {
      throw new HttpError(409, `Revenue for ${date} already exists. Use update instead.`);
    }

    const row = await RevenueModel.create(userId, { date, totalSales: Number(body.totalSales) });
    return toApi(row);
  },

  async update(userId: string, id: string, body: RevenueBody) {
    if (body.date === undefined && body.totalSales === undefined) {
      throw new HttpError(400, "Provide at least one of date or totalSales to update");
    }

    const patch: { date?: string; totalSales?: number } = {};
    if (body.date !== undefined) {
      const date = String(body.date);
      assertValidDate(date);
      patch.date = date;
    }
    if (body.totalSales !== undefined) {
      assertValidTotalSales(body.totalSales);
      patch.totalSales = Number(body.totalSales);
    }

    const row = await RevenueModel.update(userId, id, patch);
    if (!row) throw new HttpError(404, "Revenue entry not found");
    return toApi(row);
  },

  async remove(userId: string, id: string) {
    const deleted = await RevenueModel.delete(userId, id);
    if (!deleted) throw new HttpError(404, "Revenue entry not found");
  },

  async getById(userId: string, id: string) {
    const row = await RevenueModel.findById(userId, id);
    if (!row) throw new HttpError(404, "Revenue entry not found");
    return toApi(row);
  },

  // Covers both "Get Revenue" and "Get Revenue by Date" via ?date=,
  // plus range filtering and pagination.
  async list(userId: string, query: ListQuery) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 50));

    let startDate = query.startDate;
    let endDate = query.endDate;
    if (query.date) {
      assertValidDate(query.date);
      startDate = query.date;
      endDate = query.date;
    }

    const { rows, total } = await RevenueModel.list(userId, { startDate, endDate, page, limit });
    return { data: rows.map(toApi), pagination: { page, limit, total } };
  },

  // Revenue Reports: total sales for a period (daily/weekly/monthly/custom).
  async report(userId: string, query: { period?: string; date?: string; startDate?: string; endDate?: string }) {
    const { startDate, endDate } = resolveDateRange(query);
    const totalSales = await RevenueModel.sumInRange(userId, startDate, endDate);
    return { startDate, endDate, totalSales };
  },
};
