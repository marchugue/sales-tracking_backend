import { createClient } from "@supabase/supabase-js";
import { env } from "./env";

// Service-role client: full DB access, used only on the backend.
// Never expose this key or client to the frontend.
export const supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
