// 모임 목록 불러오기 + 카드 HTML 만들기 (메인과 모임 페이지가 같이 써요)
import { supabase, configured } from "./supabase.js";
import { won, esc, shortDate } from "./format.js";

// Supabase 설정 전에는 화면을 볼 수 있게 예시 모임을 보여 줘요. (체험 모드)
export const demoPrograms = [
  { id: "00000000-0000-4000-8000-000000000001", title: "1월 수요일 저녁 모임", book: "아직 정하지 않았어요", summary: "2주에 한 권, 두 달 동안 네 권을 함께 읽어요.",
    description: "한 달에 두 번 만나 읽은 책에서 마음에 남은 한 줄을 나눠요.\n첫 모임에서 함께 읽을 네 권을 정해요.",
    location: "성수", schedule: "격주 수요일 저녁 7:30", start_date: "2027-01-13", sessions: 4, price: 120000, capacity: 8, is_open: true, sort_order: 1, taken: 3 },
  { id: "00000000-0000-4000-8000-000000000002", title: "1월 토요일 오후 모임", book: "아직 정하지 않았어요", summary: "주말 오후에 천천히 읽고 이야기해요.",
    description: "토요일 오후, 카페에서 두 시간 동안 이야기를 나눠요.", location: "홍대", schedule: "격주 토요일 오후 2:00",
    start_date: "2027-01-16", sessions: 4, price: 120000, capacity: 8, is_open: true, sort_order: 2, taken: 7 },
  { id: "00000000-0000-4000-8000-000000000003", title: "12월 일요일 아침 모임", book: "아직 정하지 않았어요", summary: "일요일 아침, 짧은 소설 한 편을 함께 읽어요.",
    description: "", location: "강남", schedule: "매주 일요일 오전 10:00", start_date: "2026-12-06", sessions: 4, price: 60000, capacity: 6, is_open: true, sort_order: 3, taken: 6 },
];
const withSeats = (p) => { const left = p.capacity - (p.taken || 0); return { ...p, left, closed: !p.is_open || left <= 0 }; };

export async function getProgram(id) {
  if (!configured) { const p = demoPrograms.find((x) => x.id === id); return p ? withSeats(p) : null; }
  const [{ data: p }, { data: seat }] = await Promise.all([
    supabase.from("programs").select("*").eq("id", id).maybeSingle(),
    supabase.from("program_seats").select("*").eq("program_id", id).maybeSingle(),
  ]);
  return p ? withSeats({ ...p, taken: seat?.taken || 0 }) : null;
}

export async function loadPrograms(limit) {
  if (!configured) return { programs: demoPrograms.slice(0, limit || undefined).map(withSeats), demo: true };
  let q = supabase.from("programs").select("*").order("sort_order").order("start_date");
  if (limit) q = q.limit(limit);
  const [{ data, error }, { data: seats }] = await Promise.all([q, supabase.from("program_seats").select("*")]);
  if (error) return { error: "load-failed" };
  const taken = Object.fromEntries((seats || []).map((s) => [s.program_id, s.taken]));
  return {
    programs: data.map((p) => withSeats({ ...p, taken: taken[p.id] || 0 })),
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

export const demoNotice = '<p class="notice" style="grid-column:1/-1">체험 모드예요. Supabase를 연결하기 전이라 예시 모임을 보여 주고 있어요.</p>';

export function emptyState(kind) {
  const text = {
    "not-configured": "Supabase 설정 전이라 모임을 불러올 수 없어요. (.env 를 채워 주세요)",
    "load-failed": "모임을 불러오지 못했어요. 잠시 후 다시 들어와 주세요.",
    empty: "지금은 모집 중인 모임이 없어요. 인스타그램 @itda.pages 에서 다음 모집 소식을 가장 먼저 알려 드려요.",
  }[kind];
  return `<div class="empty">${text}</div>`;
}
