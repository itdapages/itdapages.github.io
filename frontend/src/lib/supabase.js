// Supabase 연결과 로그인 도우미
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.PUBLIC_SUPABASE_URL || "";
const key = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || "";
export const configured = /^https?:\/\//.test(url) && !url.includes("YOUR-PROJECT") && !!key;
export const supabase = configured ? createClient(url, key) : null;

export async function getSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

// 로그인이 필요한 페이지: 안 되어 있으면 로그인 화면으로 보내고, 끝나면 돌아오게 해요.
export async function requireLogin() {
  const session = await getSession();
  if (!session) {
    location.href = "/login/?next=" + encodeURIComponent(location.pathname + location.search);
    return new Promise(() => {});
  }
  return session;
}

export const displayName = (user) =>
  user?.user_metadata?.name || user?.user_metadata?.full_name || user?.user_metadata?.nickname || user?.email || "회원";
