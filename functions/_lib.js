// 서버 함수가 같이 쓰는 도우미. (파일 이름이 _ 로 시작하면 주소로 열리지 않아요.)
// 필요한 환경 변수 (Cloudflare Pages > Settings > Variables and Secrets):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TOSS_SECRET_KEY

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

export const fail = (message, status = 400) => json({ message }, status);

// Supabase REST 호출 (service role 키라서 RLS를 넘어서 읽고 쓸 수 있음: 서버에서만!)
export async function db(env, path, init = {}) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init.headers || {}),
    },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`DB ${res.status}: ${JSON.stringify(data)}`);
  return data;
}

// 브라우저가 보낸 로그인 토큰으로 회원 확인
export async function getUser(request, env) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: auth },
  });
  return res.ok ? res.json() : null;
}

export function checkEnv(env) {
  for (const k of ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "TOSS_SECRET_KEY"])
    if (!env[k]) return `서버 설정(${k})이 비어 있어요.`;
  return null;
}
