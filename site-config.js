/**
 * 대영중학교 과학B — 사이트 전역 텍스트 기본 설정 (헤더 · 배너 · 도장 · 과학 명언)
 *
 * [수정 방법]
 * 1) 교사 모드 → [✏️ 전체 텍스트 편집기] (teacher-editor.html)에서 화면으로 직접 수정
 * 2) 편집기에서 [site-config.js 내보내기] 후 이 파일을 덮어쓰면 모든 학생에게 기본값으로 영구 반영됩니다.
 */

const DEFAULT_SITE_CONFIG = {
  pageTitle: '2027학년도 과학B · 대영중학교 과학 허브',
  schoolBadge: 'DAEYOUNG MIDDLE SCHOOL · SCIENCE LAB',
  mainTitle: '2027학년도 과학B',
  subtitle: '손으로 직접 움직이며 탐구하는 모듈형 인터랙티브 실험실 · 대영중학교',
  stamps: [
    { char: '物', title: '물리' },
    { char: '化', title: '화학' },
    { char: '生', title: '생명' },
    { char: '地', title: '지구' }
  ],
  loginLabel: '🚀 수업 입장:',
  defaultRoomCode: '7042',
  enterBtnText: '입장하기',
  enterAlertText: '2027 과학B 연구실에 입장했습니다! (닉네임: 빛의 속도)',
  // 교실 다중 기기 실시간 동기화용 Firebase Realtime Database URL (여기에 입력 후 GitHub에 올리면 모든 학생 태블릿에 자동 적용됩니다)
  firebaseDbUrl: 'https://scienceb-2027-default-rtdb.asia-southeast1.firebasedatabase.app',
  quotes: [
    { q: '자연이라는 위대한 책은 수학의 언어로 쓰여 있다.', a: '갈릴레오 갈릴레이' },
    { q: '내가 더 멀리 보았다면, 그것은 거인들의 어깨 위에 서 있었기 때문이다.', a: '아이작 뉴턴' },
    { q: '과학은 단순한 지식의 집합이 아니라, 생각하는 방식이다.', a: '칼 세이건' },
    { q: '어제와 똑같이 살면서 다른 미래를 기대하는 것은 정신병 초기증세이다.', a: '알베르트 아인슈타인' },
    { q: '모든 물질은 입자이자 파동이며, 자연은 관측에 답한다.', a: '닐스 보어' },
    { q: '우리는 우주를 탐구함으로써 결국 우리 자신을 이해하게 된다.', a: '칼 세이건' }
  ]
};

window.DEFAULT_SITE_CONFIG = DEFAULT_SITE_CONFIG;
window.SITE_CONFIG_STORAGE_KEY = 'daeyoung_site_config';

window.loadSiteConfig = function loadSiteConfig() {
  const saved = localStorage.getItem(window.SITE_CONFIG_STORAGE_KEY);
  const fallback = JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG));
  if (!saved) return fallback;
  try {
    const parsed = JSON.parse(saved);
    return {
      ...fallback,
      ...parsed,
      firebaseDbUrl: typeof parsed.firebaseDbUrl === 'string' && parsed.firebaseDbUrl.trim()
        ? parsed.firebaseDbUrl.trim().replace(/\/+$/, '')
        : (fallback.firebaseDbUrl || '').trim().replace(/\/+$/, ''),
      stamps: Array.isArray(parsed.stamps) && parsed.stamps.length > 0 ? parsed.stamps : fallback.stamps,
      quotes: Array.isArray(parsed.quotes) && parsed.quotes.length > 0 ? parsed.quotes : fallback.quotes
    };
  } catch (e) {
    return fallback;
  }
};

window.getFirebaseDbUrl = function getFirebaseDbUrl() {
  try {
    const syncCfg = JSON.parse(localStorage.getItem('daeyoung_live_sync_config') || '{}');
    if (syncCfg && typeof syncCfg.firebaseDbUrl === 'string' && syncCfg.firebaseDbUrl.trim()) {
      return syncCfg.firebaseDbUrl.trim().replace(/\/+$/, '');
    }
  } catch (e) {}
  const cfg = window.loadSiteConfig ? window.loadSiteConfig() : DEFAULT_SITE_CONFIG;
  return String((cfg && cfg.firebaseDbUrl) || DEFAULT_SITE_CONFIG.firebaseDbUrl || '').trim().replace(/\/+$/, '');
};
