# 잇다 itda 홈페이지

책과 책, 사유와 사유를 잇는 독서모임 잇다의 홈페이지예요. 모임 목록, 로그인, 결제, 독서 취향 테스트가 있어요.

## 구조

| 폴더 | 내용 |
| --- | --- |
| `public/` | 화면(HTML·CSS·JS). 첫 화면, 독서 취향 테스트(`reader/`), 모임(`programs/`), 로그인, 마이페이지, 결제(`checkout/`) |
| `functions/` | 서버 코드(Cloudflare Pages Functions). 주문 만들기 `/api/orders`, 결제 승인 `/api/payments/confirm` |
| `supabase/schema.sql` | DB 표와 보안 규칙 |

- 호스팅: Cloudflare Pages (무료, 상업적 사용 가능)
- 로그인·DB: Supabase (무료 플랜)
- 결제: 토스페이먼츠 결제위젯

## 처음 설정하기 (한 번만)

### 1. Supabase
1. https://supabase.com 에서 새 프로젝트를 만들어요. 지역은 Northeast Asia (Seoul).
2. **SQL Editor**에 `supabase/schema.sql` 내용을 붙여넣고 Run. 예시 모임 2개도 같이 들어가요.
3. **Project Settings > API**에서 값 세 개를 복사해요.
   - Project URL, `anon` public 키 → `public/assets/config.js`
   - `service_role` 키 → Cloudflare 환경 변수(아래 3번). **절대 config.js에 넣지 마세요.**
4. **Authentication > URL Configuration**
   - Site URL: 실제 주소 (예: `https://itda.pages.dev`)
   - Redirect URLs: `https://itda.pages.dev/**`, 미리보기용 `https://*.itda.pages.dev/**`, 내 컴퓨터용 `http://localhost:8788/**`
5. 이메일 로그인은 바로 쓸 수 있어요. 무료 플랜은 메일 발송이 시간당 몇 통으로 제한돼서, 회원이 늘면 Authentication > SMTP 설정을 붙여 주세요.

### 2. 카카오 로그인
1. https://developers.kakao.com 에서 애플리케이션을 추가해요.
2. **앱 키**의 REST API 키, **카카오 로그인 > 보안**의 Client Secret을 만들고 복사해요.
3. **카카오 로그인**을 켜고 Redirect URI에 `https://<프로젝트>.supabase.co/auth/v1/callback` 을 넣어요.
4. **동의항목**에서 닉네임·이메일을 설정해요. (이메일은 비즈 앱 전환이 필요할 수 있어요)
5. Supabase **Authentication > Sign In / Providers > Kakao**를 켜고 REST API 키와 Client Secret을 넣어요.

### 3. Cloudflare Pages
1. https://dash.cloudflare.com > **Workers & Pages > Create > Pages > Connect to Git** 에서 이 저장소를 골라요.
2. Build command는 비워 두고, Build output directory는 `public`.
3. **Settings > Variables and Secrets**에 아래 세 개를 넣어요 (Secret으로).
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `TOSS_SECRET_KEY` (토스페이먼츠 결제위젯 시크릿 키, `test_gsk_`로 시작)
4. 배포되면 `https://<이름>.pages.dev` 주소가 생겨요. 이 주소를 Supabase Site URL에 넣어 주세요.

### 4. 토스페이먼츠
1. https://developers.tosspayments.com 에 가입하면 사업자등록 없이 테스트 키가 나와요.
2. **API 키 > 결제위젯 연동 키**의 클라이언트 키 → `public/assets/config.js`의 `TOSS_CLIENT_KEY`, 시크릿 키 → Cloudflare `TOSS_SECRET_KEY`.
3. 처음에는 토스페이먼츠 문서에 공개된 테스트 키가 들어가 있어요. 테스트 키로는 돈이 빠져나가지 않아요.
4. **실제 결제 오픈:** 사업자등록 → 토스페이먼츠 가맹 신청·심사 → 라이브 키(`live_gck_`, `live_gsk_`)로 두 곳을 바꾸면 끝이에요.

## 모임 관리
- 모임 추가·수정: Supabase **Table Editor > programs**. `price`는 원 단위, `capacity`는 정원, `is_open`을 끄면 모집 마감.
- 신청자 확인: **Table Editor > orders**에서 `status`가 `paid`인 줄. 이름·연락처·결제 금액이 있어요.
- 환불: 토스페이먼츠 상점관리자에서 취소한 뒤, 해당 주문의 `status`를 `canceled`로 바꿔요.
- 남은 자리는 결제 완료 + 결제 진행 중(15분 이내) 신청으로 계산해요.

## 내 컴퓨터에서 실행
```bash
cp .dev.vars.example .dev.vars   # 값 채우기
npx wrangler pages dev           # http://localhost:8788
```
