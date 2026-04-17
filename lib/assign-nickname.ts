import type { SupabaseClient } from "@supabase/supabase-js";
import { pickNickname } from "@/lib/nicknames";

export async function assignName(
  supabase: SupabaseClient,
  userId: string
): Promise<string> {
  const { data } = await supabase
    .from("recipes")
    .select("name")
    .eq("user_id", userId)
    .is("deleted_at", null);

  const taken = (data ?? []).map((r) => r.name as string);
  return pickNickname(taken);
}
