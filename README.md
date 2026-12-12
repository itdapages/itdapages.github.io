# 잇다 itda 홈페이지

책과 책, 사유와 사유를 잇는 독서모임 잇다의 홈페이지예요. 모임 신청·결제, 로그인, 독서 취향 테스트가 있어요.

## 구조

```
frontend/   화면 (Astro). 빌드하면 정적 파일(dist/)이 나와요 → Cloudflare Pages
  src/pages/       페이지 (메인, 모임, 로그인, 마이페이지, 결제, 약관)
  src/components/  공통 헤더·푸터
  src/layouts/     공통 틀
  src/lib/         Supabase 연결, API 호출, 사이트 정보(site.js)
  src/styles/      디자인 시스템(global.css)
  public/          이미지, 글꼴, 독서 취향 테스트(reader/)
backend/    서버 (Cloudflare Worker). 주문 만들기·결제 승인처럼 비밀 키가 필요한 일만 해요
  src/index.js     주소 연결 + CORS
  src/routes/      /api/orders, /api/payments/confirm
supabase/   DB 표와 보안 규칙 (schema.sql)
```

| 하는 일 | 서비스 | 비용 |
| --- | --- | --- |
| 화면 호스팅 | Cloudflare Pages | 무료 |
| 서버(API) | Cloudflare Workers | 무료 (하루 10만 요청) |
| 로그인·DB | Supabase | 무료 플랜 |
| 결제 | 토스페이먼츠 | 결제 수수료만 |

## 내 컴퓨터에서 실행

```bash
# 1) 백엔드
cd backend
npm install
cp .dev.vars.example .dev.vars   # 값 채우기
npm run dev                      # http://localhost:8787

# 2) 프론트엔드 (새 터미널)
cd frontend
npm install
cp .env.example .env             # 값 채우기
npm run dev                      # http://localhost:4321
```

## 처음 설정하기 (한 번만)

### 1. Supabase (로그인·DB)
1. https://supabase.com 에서 새 프로젝트. 지역은 Northeast Asia (Seoul).
2. **SQL Editor**에 `supabase/schema.sql`을 붙여넣고 Run. 예시 모임 2개도 들어가요.
3. **Project Settings > API**
   - Project URL, `anon` 키 → 프론트 `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` 키 → 백엔드 `SUPABASE_SERVICE_ROLE_KEY` (**절대 프론트에 넣지 마세요**)
4. **Authentication > URL Configuration**
   - Site URL: 실제 주소 (예: `https://itda.pages.dev`)
   - Redirect URLs: `https://itda.pages.dev/**`, `https://*.itda.pages.dev/**`, `http://localhost:4321/**`
5. 이메일 로그인은 바로 돼요. 무료 메일 발송은 시간당 몇 통뿐이라, 회원이 늘면 Authentication > SMTP 를 붙여 주세요.

### 2. 카카오 로그인
1. https://developers.kakao.com 에서 애플리케이션 추가.
2. 앱 키의 **REST API 키**, 카카오 로그인 > 보안의 **Client Secret** 복사.
3. 카카오 로그인 켜고 Redirect URI에 `https://<프로젝트>.supabase.co/auth/v1/callback`.
4. 동의항목에서 닉네임·이메일 설정 (이메일은 비즈 앱 전환이 필요할 수 있어요).
5. Supabase **Authentication > Sign In / Providers > Kakao**에 키 입력.

### 3. 토스페이먼츠 (결제)
1. https://developers.tosspayments.com 가입 → 사업자등록 없이 테스트 키가 나와요.
2. **API 키 > 결제위젯 연동 키**: 클라이언트 키 → 프론트 `PUBLIC_TOSS_CLIENT_KEY`, 시크릿 키 → 백엔드 `TOSS_SECRET_KEY`.
3. 테스트 키로는 돈이 빠져나가지 않아요.
4. **실제 오픈:** 사업자등록 → 가맹 신청·심사 → 라이브 키(`live_gck_`, `live_gsk_`)로 바꾸기. 심사 전에 `frontend/src/lib/site.js`의 사업자 정보와 약관·개인정보처리방침·환불 규정을 채워 주세요.

### 4. Cloudflare 배포
**백엔드 (Worker)**
```bash
cd backend
npx wrangler login
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put TOSS_SECRET_KEY
npm run deploy        # → https://itda-api.<계정>.workers.dev
```
`wrangler.toml`의 `ALLOWED_ORIGINS`에 프론트 주소가 들어 있어야 해요.

**프론트엔드 (Pages)**
1. 대시보드 **Workers & Pages > Create > Pages > Connect to Git** → 이 저장소.
2. Root directory `frontend`, Build command `npm run build`, Output `dist`.
3. **Settings > Variables**에 `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `PUBLIC_TOSS_CLIENT_KEY`, `PUBLIC_API_URL`(위 Worker 주소).
4. 브랜치마다 미리보기 주소가 생겨서, 머지 전에 확인할 수 있어요.

## 운영
- 모임 추가·수정: Supabase **Table Editor > programs** (`price` 원 단위, `capacity` 정원, `is_open` 끄면 마감, `image_url` 대표 사진)
- 신청자: **Table Editor > orders**에서 `status = paid`
- 환불: 토스페이먼츠 상점관리자에서 취소 → 해당 주문 `status`를 `canceled`로
- 사이트 문구·연락처·사업자 정보: `frontend/src/lib/site.js`, 메인 문구는 `frontend/src/pages/index.astro`
