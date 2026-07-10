import { supabaseAdmin } from "../config/supabase";

export interface UtilityRecord {
  id: string;
  user_id: string;
  utility_name: string;
  billing_month: string; // stored as first-of-month, e.g. "2026-07-01"
  monthly_cost: number;
  description: string | null;
  created_at: string;
  updated_at: string;
}

interface ListOptions {
  billingMonth?: string;
  page: number;
  limit: number;
}

interface ListResult {
  rows: UtilityRecord[];
  total: number;
}

interface CreateInput {
  utilityName: string;
  billingMonth: string;
  monthlyCost: number;
  description: string | null;
}

interface UpdateInput {
  utilityName?: string;
  billingMonth?: string;
  monthlyCost?: number;
  description?: string | null;
}

// Model layer: only place in the app that talks directly to Supabase for
// the `utilities` table. Services should never call supabaseAdmin directly.
export const UtilityModel = {
  async findByNameAndMonth(userId: string, utilityName: string, billingMonth: string): Promise<UtilityRecord | null> {
    const { data, error } = await supabaseAdmin
      .from("utilities")
      .select("*")
      .eq("user_id", userId)
      .ilike("utility_name", utilityName)
      .eq("billing_month", billingMonth)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async findById(userId: string, id: string): Promise<UtilityRecord | null> {
    const { data, error } = await supabaseAdmin
      .from("utilities")
      .select("*")
      .eq("user_id", userId)
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async list(userId: string, opts: ListOptions): Promise<ListResult> {
    let query = supabaseAdmin
      .from("utilities")
      .select("*", { count: "exact" })
      .eq("user_id", userId)
      .order("billing_month", { ascending: false })
      .order("utility_name", { ascending: true });

    if (opts.billingMonth) query = query.eq("billing_month", opts.billingMonth);

    const from = (opts.page - 1) * opts.limit;
    const to = from + opts.limit - 1;

    const { data, error, count } = await query.range(from, to);
    if (error) throw error;
    return { rows: data ?? [], total: count ?? 0 };
  },

  // Used by the Break-even Point report: total fixed cost for one billing month.
  async sumForMonth(userId: string, billingMonth: string): Promise<number> {
    const { data, error } = await supabaseAdmin
      .from("utilities")
      .select("monthly_cost")
      .eq("user_id", userId)
      .eq("billing_month", billingMonth);

    if (error) throw error;
    return (data ?? []).reduce((sum, row) => sum + Number(row.monthly_cost), 0);
  },

  async create(userId: string, input: CreateInput): Promise<UtilityRecord> {
    const { data, error } = await supabaseAdmin
      .from("utilities")
      .insert({
        user_id: userId,
        utility_name: input.utilityName,
        billing_month: input.billingMonth,
        monthly_cost: input.monthlyCost,
        description: input.description,
      })
      .select("*")
      .single();

    if (error) throw error;
    return data;
  },

  async update(userId: string, id: string, input: UpdateInput): Promise<UtilityRecord | null> {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (input.utilityName !== undefined) patch.utility_name = input.utilityName;
    if (input.billingMonth !== undefined) patch.billing_month = input.billingMonth;
    if (input.monthlyCost !== undefined) patch.monthly_cost = input.monthlyCost;
    if (input.description !== undefined) patch.description = input.description;

    const { data, error } = await supabaseAdmin
      .from("utilities")
      .update(patch)
      .eq("user_id", userId)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async delete(userId: string, id: string): Promise<boolean> {
    const { data, error } = await supabaseAdmin
      .from("utilities")
      .delete()
      .eq("user_id", userId)
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    return !!data;
  },
};
