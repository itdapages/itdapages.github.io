// 모든 페이지가 같이 쓰는 코드: Supabase 연결, 로그인 상태, 작은 도우미 함수
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

export const configured = !SUPABASE_URL.includes("YOUR-PROJECT");
export const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

export async function getSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

// 로그인이 필요한 페이지: 안 되어 있으면 로그인 화면으로 보내고, 끝나면 돌아오게 함
export async function requireLogin() {
  const session = await getSession();
  if (!session) {
    location.href = "/login/?next=" + encodeURIComponent(location.pathname + location.search);
    return new Promise(() => {});
  }
  return session;
}

// 서버 함수 호출 (로그인 토큰을 같이 보냄)
export async function api(path, body) {
  const session = await getSession();
  const res = await fetch(path, {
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

export const won = (n) => Number(n).toLocaleString("ko-KR") + "원";
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const dateKo = (d) => d ? new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "short" }) : "";

// 맨 위 메뉴의 로그인/마이페이지 버튼
async function paintNav() {
  const slot = document.querySelector("[data-auth-slot]");
  if (!slot) return;
  const session = await getSession();
  slot.innerHTML = session
    ? '<a class="nav-link" href="/mypage/">마이페이지</a>'
    : '<a class="nav-link" href="/login/">로그인</a>';
}
paintNav();
supabase?.auth.onAuthStateChange(() => paintNav());

export function notConfiguredMessage(el) {
  el.innerHTML = '<div class="card empty"><p>아직 Supabase 설정이 안 되어 있어요.<br><code>assets/config.js</code> 에 주소와 키를 넣어 주세요.</p></div>';
}
