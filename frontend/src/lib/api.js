// 백엔드(Worker) 호출. 로그인 토큰을 같이 보내요.
import { getSession } from "./supabase.js";

const base = (import.meta.env.PUBLIC_API_URL || "").replace(/\/$/, "");

export async function api(path, body) {
  const session = await getSession();
  const res = await fetch(base + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(session ? { Authorization: "Bearer " + session.access_token } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "잠시 후 다시 시도해 주세요.");
  return data;
}
