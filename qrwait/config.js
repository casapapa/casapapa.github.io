// Qding PWA 공개 설정
// publishable key만 넣는다. secret / service_role key는 절대 넣지 않는다.
window.QDING_CONFIG = {
  supabaseUrl: 'https://mjxemivhzildujpirukv.supabase.co',
  supabasePublishableKey: 'sb_publishable_09OhnOrdXFzsmvZLiR2WHA_nYsRK14x',
  // 가게 QR 코드에 들어갈 손님 대기 접수 페이지 주소 (?store=<가게 id>가 붙음)
  waitPageUrl: 'https://casapapa.github.io/qrwait/wait.html',
};
