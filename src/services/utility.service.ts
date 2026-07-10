import { HttpError } from "../utils/HttpError";
import { toBillingMonth } from "../utils/dateRange";
import { UtilityModel, UtilityRecord } from "../models/utility.model";

interface UtilityBody {
  utilityName?: unknown;
  billingMonth?: unknown;
  monthlyCost?: unknown;
  description?: unknown;
}

interface ListQuery {
  billingMonth?: string;
  page?: string;
  limit?: string;
}

function toApi(row: UtilityRecord) {
  return {
    id: row.id,
    utilityName: row.utility_name,
    billingMonth: row.billing_month.slice(0, 7), // "YYYY-MM" back to the client
    monthlyCost: Number(row.monthly_cost),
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

function assertValidMonthlyCost(monthlyCost: unknown) {
  if (monthlyCost === undefined || monthlyCost === null || monthlyCost === "") {
    throw new HttpError(400, "monthlyCost is required");
  }
  const n = Number(monthlyCost);
  if (!Number.isFinite(n) || n <= 0) {
    throw new HttpError(400, "monthlyCost must be a number greater than 0");
  }
}

// Service layer: business logic + orchestration. No direct DB or HTTP access.
export const UtilityService = {
  async create(userId: string, body: UtilityBody) {
    const utilityName = assertNonEmptyString(body.utilityName, "utilityName");
    assertValidMonthlyCost(body.monthlyCost);
    if (body.billingMonth === undefined || body.billingMonth === null || body.billingMonth === "") {
      throw new HttpError(400, "billingMonth is required (format: YYYY-MM)");
    }
    const billingMonth = toBillingMonth(String(body.billingMonth));

    const existing = await UtilityModel.findByNameAndMonth(userId, utilityName, billingMonth);
    if (existing) {
      throw new HttpError(409, `${utilityName} already has an entry for ${billingMonth.slice(0, 7)}`);
    }

    const row = await UtilityModel.create(userId, {
      utilityName,
      billingMonth,
      monthlyCost: Number(body.monthlyCost),
      description: body.description ? String(body.description) : null,
    });
    return toApi(row);
  },

  async update(userId: string, id: string, body: UtilityBody) {
    const patch: {
      utilityName?: string;
      billingMonth?: string;
      monthlyCost?: number;
      description?: string | null;
    } = {};

    if (body.utilityName !== undefined) patch.utilityName = assertNonEmptyString(body.utilityName, "utilityName");
    if (body.monthlyCost !== undefined) {
      assertValidMonthlyCost(body.monthlyCost);
      patch.monthlyCost = Number(body.monthlyCost);
    }
    if (body.billingMonth !== undefined) {
      patch.billingMonth = toBillingMonth(String(body.billingMonth));
    }
    if (body.description !== undefined) {
      patch.description = body.description ? String(body.description) : null;
    }

    if (Object.keys(patch).length === 0) {
      throw new HttpError(400, "Provide at least one field to update");
    }

    const row = await UtilityModel.update(userId, id, patch);
    if (!row) throw new HttpError(404, "Utility entry not found");
    return toApi(row);
  },

  async remove(userId: string, id: string) {
    const deleted = await UtilityModel.delete(userId, id);
    if (!deleted) throw new HttpError(404, "Utility entry not found");
  },

  async getById(userId: string, id: string) {
    const row = await UtilityModel.findById(userId, id);
    if (!row) throw new HttpError(404, "Utility entry not found");
    return toApi(row);
  },

  async list(userId: string, query: ListQuery) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 50));
    const billingMonth = query.billingMonth ? toBillingMonth(String(query.billingMonth)) : undefined;

    const { rows, total } = await UtilityModel.list(userId, { billingMonth, page, limit });
    return { data: rows.map(toApi), pagination: { page, limit, total } };
  },
};
