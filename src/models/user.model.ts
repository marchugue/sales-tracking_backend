import { supabaseAdmin } from "../config/supabase";

export interface UserRecord {
  id: string;
  username: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

// Model layer: only place in the app that talks directly to Supabase for
// the `users` table. Services should never call supabaseAdmin directly.
export const UserModel = {
  async findByUsername(username: string): Promise<UserRecord | null> {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .ilike("username", username)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async findById(id: string): Promise<UserRecord | null> {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async create(username: string, passwordHash: string): Promise<UserRecord> {
    const { data, error } = await supabaseAdmin
      .from("users")
      .insert({ username, password_hash: passwordHash })
      .select("*")
      .single();

    if (error) throw error;
    return data;
  },
};
