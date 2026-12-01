// Supabase 공개 접속 정보 (브라우저용 publishable 키라 공개돼도 안전.
// 데이터는 RLS와 DB 함수로만 접근 가능)
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zjoaqlbzpsafderfcnxq.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_CWzZDwcNXOidSuOkF6GqXQ_WS9T3tEU";
