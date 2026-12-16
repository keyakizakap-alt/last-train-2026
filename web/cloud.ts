import { createClient } from "@supabase/supabase-js";
import { validate, type Game } from "./game";
import { validateStory, type Story } from "./story";
import { validateProfile, type Profile } from "./adapt";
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
export type Bundle = { game: Game; story?: Story; profile?: Profile };
/** 便・物語・解き方の記録をまとめて保存する。旧形式（便だけ）の復元にも対応 */
export async function backup(b?: Bundle): Promise<Bundle> {
  const { user } = await session();
  if (b) {
    const state = {
      v: 2,
      game: validate(b.game),
      story: b.story && validateStory(b.story),
      profile: b.profile && validateProfile(b.profile),
    };
    const { error } = await db
      .from("train_saves")
      .upsert({ owner: user.id, state });
    if (error) throw error;
    return b;
  }
  const { data, error } = await db
    .from("train_saves")
    .select("state")
    .eq("owner", user.id)
    .single();
  if (error) throw error;
  const s = data.state;
  if (s?.v === 2)
    return {
      game: validate(s.game),
      story: s.story ? validateStory(s.story) : undefined,
      profile: s.profile ? validateProfile(s.profile) : undefined,
    };
  return { game: validate(s) };
}
