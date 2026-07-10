import { HttpError } from "../utils/HttpError";
import { assertValidDate, resolveDateRange } from "../utils/dateRange";
import { CogsModel, CogsRecord } from "../models/cogs.model";

interface CogsBody {
  date?: unknown;
  productItem?: unknown;
  unitOfMeasure?: unknown;
  cost?: unknown;
  description?: unknown;
}

interface ListQuery {
  date?: string;
  startDate?: string;
  endDate?: string;
  page?: string;
  limit?: string;
}

function toApi(row: CogsRecord) {
  return {
    id: row.id,
    date: row.date,
    productItem: row.product_item,
    unitOfMeasure: row.unit_of_measure,
    cost: Number(row.cost),
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new HttpError(400, `${fieldName} is required`);
  }
  return value.trim();
}

function assertValidCost(cost: unknown) {
  if (cost === undefined || cost === null || cost === "") {
    throw new HttpError(400, "cost is required");
  }
  const n = Number(cost);
  if (!Number.isFinite(n) || n <= 0) {
    throw new HttpError(400, "cost must be a number greater than 0");
  }
}

// Service layer: business logic + orchestration. No direct DB or HTTP access.
export const CogsService = {
  async create(userId: string, body: CogsBody) {
    const productItem = assertNonEmptyString(body.productItem, "productItem");
    const unitOfMeasure = assertNonEmptyString(body.unitOfMeasure, "unitOfMeasure");
    assertValidCost(body.cost);
    if (body.date === undefined || body.date === null || body.date === "") {
      throw new HttpError(400, "date is required");
    }
    const date = String(body.date);
    assertValidDate(date);

    const row = await CogsModel.create(userId, {
      date,
      productItem,
      unitOfMeasure,
      cost: Number(body.cost),
      description: body.description ? String(body.description) : null,
    });
    return toApi(row);
  },

  async update(userId: string, id: string, body: CogsBody) {
    const patch: {
      date?: string;
      productItem?: string;
      unitOfMeasure?: string;
      cost?: number;
      description?: string | null;
    } = {};

    if (body.productItem !== undefined) patch.productItem = assertNonEmptyString(body.productItem, "productItem");
    if (body.unitOfMeasure !== undefined) patch.unitOfMeasure = assertNonEmptyString(body.unitOfMeasure, "unitOfMeasure");
    if (body.cost !== undefined) {
      assertValidCost(body.cost);
      patch.cost = Number(body.cost);
    }
    if (body.date !== undefined) {
      const date = String(body.date);
      assertValidDate(date);
      patch.date = date;
    }
    if (body.description !== undefined) {
      patch.description = body.description ? String(body.description) : null;
    }

    if (Object.keys(patch).length === 0) {
      throw new HttpError(400, "Provide at least one field to update");
    }

    const row = await CogsModel.update(userId, id, patch);
    if (!row) throw new HttpError(404, "COGS entry not found");
    return toApi(row);
  },

  async remove(userId: string, id: string) {
    const deleted = await CogsModel.delete(userId, id);
    if (!deleted) throw new HttpError(404, "COGS entry not found");
  },

  async getById(userId: string, id: string) {
    const row = await CogsModel.findById(userId, id);
    if (!row) throw new HttpError(404, "COGS entry not found");
    return toApi(row);
  },

  // Covers both "Get COGS" and "Get COGS by Date" via ?date=,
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

    const { rows, total } = await CogsModel.list(userId, { startDate, endDate, page, limit });
    return { data: rows.map(toApi), pagination: { page, limit, total } };
  },

  // COGS Reports: total cost for a period (daily/weekly/monthly/custom).
  async report(userId: string, query: { period?: string; date?: string; startDate?: string; endDate?: string }) {
    const { startDate, endDate } = resolveDateRange(query);
    const totalCost = await CogsModel.sumInRange(userId, startDate, endDate);
    return { startDate, endDate, totalCost };
  },
};
