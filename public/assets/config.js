// 브라우저에 공개돼도 괜찮은 값만 여기에 넣어요. (비밀 키는 Cloudflare 환경 변수에!)
// Supabase: 대시보드 > Project Settings > API 의 Project URL, anon public key
// 토스페이먼츠: 개발자센터 > API 키 > 결제위젯 연동 키 > 클라이언트 키 (test_gck_ 로 시작)
export const SUPABASE_URL = "https://YOUR-PROJECT.supabase.co";
export const SUPABASE_ANON_KEY = "YOUR-SUPABASE-ANON-KEY";
// 아래는 토스페이먼츠 문서에 공개된 테스트용 키예요. 내 키를 받으면 바꿔 주세요.
export const TOSS_CLIENT_KEY = "test_gck_docs_Ovk5rk1EwkEbP0W43n07xlzm";
