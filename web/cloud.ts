import { createClient } from "@supabase/supabase-js";
import { validate, type Game } from "./game";
const db = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  { auth: { detectSessionInUrl: false } },
);
let pending: Promise<void> | undefined;
async function connect() {
  if (!(await db.auth.getSession()).data.session) {
    const { error } = await db.auth.signInAnonymously();
    if (error) throw error;
  }
}
export async function session() {
  await (pending ??= connect().finally(() => (pending = undefined)));
  const { data } = await db.auth.getSession();
  if (!data.session) throw Error();
  return data.session;
}
export async function backup(g?: Game) {
  const { user } = await session();
  if (g) {
    const { error } = await db
      .from("train_saves")
      .upsert({ owner: user.id, state: validate(g) });
    if (error) throw error;
    return g;
  }
  const { data, error } = await db
    .from("train_saves")
    .select("state")
    .eq("owner", user.id)
    .single();
  if (error) throw error;
  return validate(data.state);
}
