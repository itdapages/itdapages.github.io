// 모임 목록 불러오기 + 카드 HTML 만들기 (메인과 모임 페이지가 같이 써요)
import { supabase, configured } from "./supabase.js";
import { won, esc, shortDate } from "./format.js";

export async function loadPrograms(limit) {
  if (!configured) return { error: "not-configured" };
  let q = supabase.from("programs").select("*").order("sort_order").order("start_date");
  if (limit) q = q.limit(limit);
  const [{ data, error }, { data: seats }] = await Promise.all([q, supabase.from("program_seats").select("*")]);
  if (error) return { error: "load-failed" };
  const taken = Object.fromEntries((seats || []).map((s) => [s.program_id, s.taken]));
  return {
    programs: data.map((p) => {
      const left = p.capacity - (taken[p.id] || 0);
      return { ...p, left, closed: !p.is_open || left <= 0 };
    }),
  };
}

export function status(p) {
  if (p.closed) return '<span class="tag tag-closed">모집 마감</span>';
  if (p.left <= 2) return `<span class="tag tag-hot">마감 임박 · ${p.left}자리</span>`;
  return '<span class="tag tag-open">모집 중</span>';
}

export function programCard(p) {
  const meta = [p.location, p.schedule].filter(Boolean).map(esc).join(" · ");
  return `<a class="program-card${p.closed ? " is-closed" : ""}" href="/programs/view/?id=${p.id}">
    <div class="program-card__cover">${p.image_url ? `<img src="${esc(p.image_url)}" alt="" loading="lazy">` : `<img src="/img/icon-books.webp" alt="" loading="lazy" class="placeholder">`}</div>
    <div class="program-card__body">
      ${status(p)}
      <h3>${esc(p.title)}</h3>
      <p class="program-card__summary">${esc(p.summary)}</p>
      <p class="program-card__meta">${meta}${p.start_date ? `<br>${shortDate(p.start_date)} 시작${p.sessions ? ` · ${p.sessions}회` : ""}` : ""}</p>
      <p class="program-card__price">${won(p.price)}</p>
    </div>
  </a>`;
}

export function emptyState(kind) {
  const text = {
    "not-configured": "Supabase 설정 전이라 모임을 불러올 수 없어요. (.env 를 채워 주세요)",
    "load-failed": "모임을 불러오지 못했어요. 잠시 후 다시 들어와 주세요.",
    empty: "지금은 모집 중인 모임이 없어요. 인스타그램 @itda.pages 에서 다음 모집 소식을 가장 먼저 알려 드려요.",
  }[kind];
  return `<div class="empty">${text}</div>`;
}
