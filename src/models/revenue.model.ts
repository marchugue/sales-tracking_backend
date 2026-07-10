import { supabaseAdmin } from "../config/supabase";

export interface RevenueRecord {
  id: string;
  user_id: string;
  date: string;
  total_sales: number;
  created_at: string;
  updated_at: string;
}

interface ListOptions {
  startDate?: string;
  endDate?: string;
  page: number;
  limit: number;
}

interface ListResult {
  rows: RevenueRecord[];
  total: number;
}

interface CreateInput {
  date: string;
  totalSales: number;
}

interface UpdateInput {
  date?: string;
  totalSales?: number;
}

// Model layer: only place in the app that talks directly to Supabase for
// the `revenue` table. Services should never call supabaseAdmin directly.
export const RevenueModel = {
  async findByUserAndDate(userId: string, date: string): Promise<RevenueRecord | null> {
    const { data, error } = await supabaseAdmin
      .from("revenue")
      .select("*")
      .eq("user_id", userId)
      .eq("date", date)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async findById(userId: string, id: string): Promise<RevenueRecord | null> {
    const { data, error } = await supabaseAdmin
      .from("revenue")
      .select("*")
      .eq("user_id", userId)
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async list(userId: string, opts: ListOptions): Promise<ListResult> {
    let query = supabaseAdmin
      .from("revenue")
      .select("*", { count: "exact" })
      .eq("user_id", userId)
      .order("date", { ascending: false });

    if (opts.startDate) query = query.gte("date", opts.startDate);
    if (opts.endDate) query = query.lte("date", opts.endDate);

    const from = (opts.page - 1) * opts.limit;
    const to = from + opts.limit - 1;

    const { data, error, count } = await query.range(from, to);
    if (error) throw error;
    return { rows: data ?? [], total: count ?? 0 };
  },

  // Used by report endpoints (Revenue Reports + Financial Reports). Sums in
  // the DB rather than pulling every row into memory.
  async sumInRange(userId: string, startDate: string, endDate: string): Promise<number> {
    const { data, error } = await supabaseAdmin
      .from("revenue")
      .select("total_sales")
      .eq("user_id", userId)
      .gte("date", startDate)
      .lte("date", endDate);

    if (error) throw error;
    return (data ?? []).reduce((sum, row) => sum + Number(row.total_sales), 0);
  },

  async create(userId: string, input: CreateInput): Promise<RevenueRecord> {
    const { data, error } = await supabaseAdmin
      .from("revenue")
      .insert({ user_id: userId, date: input.date, total_sales: input.totalSales })
      .select("*")
      .single();

    if (error) throw error;
    return data;
  },

  async update(userId: string, id: string, input: UpdateInput): Promise<RevenueRecord | null> {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (input.date !== undefined) patch.date = input.date;
    if (input.totalSales !== undefined) patch.total_sales = input.totalSales;

    const { data, error } = await supabaseAdmin
      .from("revenue")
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
      .from("revenue")
      .delete()
      .eq("user_id", userId)
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    return !!data;
  },
};
