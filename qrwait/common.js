// Qding PWA 공통: Supabase 클라이언트, RPC 호출, 에러 문구, 폴링, 서비스워커
// 규칙: 손님 페이지는 테이블 직접 접근 금지, RPC만 사용 (admin/은 로그인 후 RLS 범위 내 조회 허용)
(function () {
  const POLL_INTERVAL_MS = 5000;
  const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const config = window.QDING_CONFIG || {};
  const configured =
    Boolean(config.supabaseUrl && config.supabasePublishableKey) &&
    !config.supabaseUrl.includes('YOUR_PROJECT') &&
    !config.supabasePublishableKey.includes('YOUR_PUBLISHABLE_KEY');

  const db = configured
    ? window.supabase.createClient(
        config.supabaseUrl,
        config.supabasePublishableKey,
      )
    : null;

  // RPC에서 raise하는 에러 메시지 → 사용자 문구
  const RPC_ERROR_MESSAGES = {
    QRWAIT_STORE_NOT_FOUND: '가게를 찾을 수 없어요. QR 코드를 다시 확인해 주세요.',
    QRWAIT_STORE_CLOSED: '지금은 대기 접수를 받지 않아요.',
    QRWAIT_FORBIDDEN: '권한이 없어요.',
  };

  function errorMessage(error) {
    if (!error) return '문제가 발생했어요. 잠시 후 다시 시도해 주세요.';
    if (RPC_ERROR_MESSAGES[error.message]) {
      return RPC_ERROR_MESSAGES[error.message];
    }
    if (error.code === 'invalid_credentials') {
      return '이메일 또는 비밀번호가 올바르지 않아요.';
    }
    if (!navigator.onLine || error.name === 'TypeError') {
      return '네트워크 연결을 확인해 주세요.';
    }
    return error.message || '문제가 발생했어요. 잠시 후 다시 시도해 주세요.';
  }

  // RPC 호출. returns table 함수는 첫 행(없으면 null)을 반환
  async function rpcSingle(name, params) {
    const { data, error } = await db.rpc(name, params);
    if (error) throw error;
    if (Array.isArray(data)) return data.length > 0 ? data[0] : null;
    return data;
  }

  function isUuid(value) {
    return Boolean(value) && UUID_PATTERN.test(value);
  }

  // ?store=<id>를 읽고 기억. 없으면 마지막으로 쓴 가게 id 사용(홈 화면 앱 실행 대비)
  function getStoreId(rememberKey) {
    const fromUrl = new URLSearchParams(location.search).get('store');
    if (fromUrl && UUID_PATTERN.test(fromUrl)) {
      localStorage.setItem(rememberKey, fromUrl);
      return fromUrl;
    }
    const remembered = localStorage.getItem(rememberKey);
    return remembered && UUID_PATTERN.test(remembered) ? remembered : null;
  }

  // 5초 폴링. 화면이 숨겨지면 멈추고, 다시 보이면 즉시 실행 후 재개
  function startPolling(task) {
    let timer = null;
    let running = false;

    const run = async () => {
      if (running) return; // 이전 요청이 아직 진행 중이면 건너뜀
      running = true;
      try {
        await task();
      } finally {
        running = false;
      }
    };
    const resume = () => {
      if (timer) return;
      run();
      timer = setInterval(run, POLL_INTERVAL_MS);
    };
    const pause = () => {
      clearInterval(timer);
      timer = null;
    };
    const onVisibilityChange = () => (document.hidden ? pause() : resume());

    document.addEventListener('visibilitychange', onVisibilityChange);
    if (!document.hidden) resume();

    return {
      refresh: run,
      stop() {
        pause();
        document.removeEventListener('visibilitychange', onVisibilityChange);
      },
    };
  }

  function formatTime(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(console.error);
    }
  }

  window.Qding = {
    db,
    configured,
    errorMessage,
    rpcSingle,
    isUuid,
    getStoreId,
    startPolling,
    formatTime,
    registerServiceWorker,
  };
})();
