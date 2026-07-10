import { supabaseAdmin } from "../config/supabase";

export interface CogsRecord {
  id: string;
  user_id: string;
  date: string;
  product_item: string;
  unit_of_measure: string;
  cost: number;
  description: string | null;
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
  rows: CogsRecord[];
  total: number;
}

interface CreateInput {
  date: string;
  productItem: string;
  unitOfMeasure: string;
  cost: number;
  description: string | null;
}

interface UpdateInput {
  date?: string;
  productItem?: string;
  unitOfMeasure?: string;
  cost?: number;
  description?: string | null;
}

// Model layer: only place in the app that talks directly to Supabase for
// the `cogs` table. Services should never call supabaseAdmin directly.
export const CogsModel = {
  async findById(userId: string, id: string): Promise<CogsRecord | null> {
    const { data, error } = await supabaseAdmin
      .from("cogs")
      .select("*")
      .eq("user_id", userId)
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async list(userId: string, opts: ListOptions): Promise<ListResult> {
    let query = supabaseAdmin
      .from("cogs")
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

  // Used by report endpoints (COGS Reports + Financial Reports).
  async sumInRange(userId: string, startDate: string, endDate: string): Promise<number> {
    const { data, error } = await supabaseAdmin
      .from("cogs")
      .select("cost")
      .eq("user_id", userId)
      .gte("date", startDate)
      .lte("date", endDate);

    if (error) throw error;
    return (data ?? []).reduce((sum, row) => sum + Number(row.cost), 0);
  },

  async create(userId: string, input: CreateInput): Promise<CogsRecord> {
    const { data, error } = await supabaseAdmin
      .from("cogs")
      .insert({
        user_id: userId,
        date: input.date,
        product_item: input.productItem,
        unit_of_measure: input.unitOfMeasure,
        cost: input.cost,
        description: input.description,
      })
      .select("*")
      .single();

    if (error) throw error;
    return data;
  },

  async update(userId: string, id: string, input: UpdateInput): Promise<CogsRecord | null> {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (input.date !== undefined) patch.date = input.date;
    if (input.productItem !== undefined) patch.product_item = input.productItem;
    if (input.unitOfMeasure !== undefined) patch.unit_of_measure = input.unitOfMeasure;
    if (input.cost !== undefined) patch.cost = input.cost;
    if (input.description !== undefined) patch.description = input.description;

    const { data, error } = await supabaseAdmin
      .from("cogs")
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
      .from("cogs")
      .delete()
      .eq("user_id", userId)
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    return !!data;
  },
};
