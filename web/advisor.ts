// Adaption への問い合わせ。送るのは区分の列挙値だけで、返ってきたIDが許可リストにない場合は使わない。
export type Advice =
  | {
      kind: "hint";
      puzzle: string;
      level: 1 | 2;
      mistake: string;
      attempts: string;
      previous: string;
    }
  | {
      kind: "pace";
      speed: string;
      hints: string;
      misses: string;
      pref: string;
      tier: string;
    }
  | {
      kind: "voice";
      speed: string;
      hints: string;
      misses: string;
      pref: string;
    };

export const aiAvailable =
  import.meta.env.VITE_AI_ENABLED === "true" &&
  Boolean(
    import.meta.env.VITE_SUPABASE_URL &&
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  );

/** 失敗・時間切れ・許可外のときは null を返し、呼び出し側は端末内のルールに戻る */
export async function advise(
  body: Advice,
  allowed: readonly string[],
  signal?: AbortSignal,
): Promise<string | null> {
  if (!aiAvailable) return null;
  const request = new AbortController(),
    stop = () => request.abort();
  signal?.addEventListener("abort", stop, { once: true });
  const timer = setTimeout(stop, 5000);
  try {
    const token = await Promise.race([
      import("./cloud").then((c) => c.session()),
      new Promise<never>((_, reject) =>
        request.signal.addEventListener("abort", () => reject(Error("abort")), {
          once: true,
        }),
      ),
    ]);
    const res = await fetch("/api/adapt", {
      method: "POST",
      signal: request.signal,
      headers: {
        Authorization: "Bearer " + token.access_token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const result = await res.json();
    const id = result?.id;
    if (
      !res.ok ||
      result.source !== "adaption" ||
      typeof id !== "string" ||
      !allowed.includes(id)
    )
      return null;
    return id;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}
