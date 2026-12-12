-- 잇다 홈페이지 DB 구조
-- Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여넣고 Run 하세요. 여러 번 실행해도 괜찮아요.

-- 1) 모임 (관리자가 Table Editor 에서 직접 추가·수정)
create table if not exists public.programs (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,                 -- 예: 1월 수요일 저녁 모임
  book          text,                          -- 함께 읽을 책
  summary       text,                          -- 목록에 보이는 한 줄 소개
  description   text,                          -- 상세 페이지 본문 (줄바꿈 그대로 보여요)
  location      text,                          -- 예: 성수
  schedule      text,                          -- 예: 매주 수요일 저녁 7:30
  start_date    date,
  sessions      int,                           -- 모임 횟수
  price         int not null check (price >= 0),  -- 원 단위
  capacity      int not null check (capacity > 0),
  image_url     text,
  is_open       boolean not null default true, -- false 면 '모집 마감'
  sort_order    int not null default 0,
  created_at    timestamptz not null default now()
);

-- 2) 신청·결제 (서버 함수만 쓰고, 회원은 자기 것만 읽음)
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_id        text not null unique,          -- 토스페이먼츠에 보내는 주문번호
  user_id         uuid not null references auth.users(id) on delete cascade,
  program_id      uuid not null references public.programs(id),
  amount          int not null,
  status          text not null default 'pending' check (status in ('pending','paid','failed','canceled')),
  applicant_name  text not null,
  applicant_phone text not null,
  payment_key     text,
  method          text,
  paid_at         timestamptz,
  created_at      timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders(user_id);
create index if not exists orders_program_idx on public.orders(program_id, status);

-- 3) 보안 규칙 (RLS)
alter table public.programs enable row level security;
alter table public.orders   enable row level security;

drop policy if exists "모임은 누구나 볼 수 있음" on public.programs;
create policy "모임은 누구나 볼 수 있음" on public.programs for select using (true);

drop policy if exists "내 신청만 볼 수 있음" on public.orders;
create policy "내 신청만 볼 수 있음" on public.orders for select using (auth.uid() = user_id);
-- orders 의 추가·수정은 서버 함수(service role 키)만 할 수 있어요. 따로 정책을 만들지 않아요.

-- 4) 남은 자리: 결제 완료 + 결제 진행 중(15분 이내) 신청을 자리로 셈
create or replace view public.program_seats
with (security_invoker = false) as
select p.id as program_id,
       p.capacity,
       coalesce(count(o.id) filter (
         where o.status = 'paid'
            or (o.status = 'pending' and o.created_at > now() - interval '15 minutes')
       ), 0)::int as taken
from public.programs p
left join public.orders o on o.program_id = p.id
group by p.id;
grant select on public.program_seats to anon, authenticated;

-- 5) 예시 모임 (필요 없으면 Table Editor 에서 지우세요)
insert into public.programs (title, book, summary, description, location, schedule, start_date, sessions, price, capacity, sort_order)
select * from (values
  ('1월 수요일 저녁 모임', '아직 정하지 않았어요', '2주에 한 권, 두 달 동안 네 권을 함께 읽어요.',
   E'한 달에 두 번 만나 읽은 책에서 마음에 남은 한 줄을 나눠요.\n첫 모임에서 함께 읽을 네 권을 정해요.',
   '성수', '격주 수요일 저녁 7:30', date '2027-01-13', 4, 120000, 8, 1),
  ('1월 토요일 오후 모임', '아직 정하지 않았어요', '주말 오후에 천천히 읽고 이야기해요.',
   E'토요일 오후, 카페에서 두 시간 동안 이야기를 나눠요.',
   '홍대', '격주 토요일 오후 2:00', date '2027-01-16', 4, 120000, 8, 2)
) as v
where not exists (select 1 from public.programs);
