/**
 * 대영중학교 과학B — 중앙 클라우드 자동 저장소 (Firebase Realtime Database)
 * 파일명: cloud-store.js
 *
 * [핵심 원칙]
 * - "내 브라우저(localStorage)에만 저장"하지 않고, 모든 설정·교육과정·포스터·진도 데이터를
 *   중앙 서버(Firebase)에 직접 읽고 씁니다.
 * - 구글 계정을 바꾸거나, 시크릿 창, 교실 PC, 학생 갤럭시 탭 어디서 접속해도
 *   항상 똑같은 최신 상태가 즉시(0.1초) 반영됩니다.
 */

(function (global) {
  'use strict';

  // 기존 Firebase 규칙(rooms: read/write)에서 별도 설정 없이 즉시 동작하는 중앙 데이터 경로
  const CLOUD_NODE = 'rooms/__siteData__';

  const DEFAULT_CURRICULUM_PLAN = {
    title: '2027학년도 대영중학교 과학B 교육과정 안내',
    summary: '손으로 직접 움직이고 데이터를 해석하며 과학 핵심 개념을 탐구하는 학년별 연간 교육과정 및 평가 안내입니다.',
    items: [
      {
        badge: '수업 운영',
        title: '실시간 탐구 + 자율 복습 2-Track 수업',
        body: '수업 시간에는 칠판의 4자리 코드로 입장해 함께 탐구하고, 수업 후에는 하단 차시 목록에서 언제든 복습 및 A4 학습지 열람이 가능합니다.'
      },
      {
        badge: '평가 계획',
        title: '지필평가 및 과정 중심 수행평가',
        body: '단원별 핵심 개념 이해(지필평가)와 실험 탐구·모형 해석·학습지 포트폴리오(수행평가)를 균형 있게 반영합니다.'
      },
      {
        badge: '수업 준비',
        title: '태블릿 S펜 필기 & 삼성 노트 보관',
        body: '수업 화면 위에서 S펜으로 바로 필기한 뒤 PDF로 저장하거나 삼성 노트로 공유해 나만의 과학 노트를 만들 수 있습니다.'
      }
    ]
  };

  function getBaseUrl() {
    if (typeof global.getFirebaseDbUrl === 'function') {
      return global.getFirebaseDbUrl();
    }
    if (global.DEFAULT_SITE_CONFIG && global.DEFAULT_SITE_CONFIG.firebaseDbUrl) {
      return String(global.DEFAULT_SITE_CONFIG.firebaseDbUrl).trim().replace(/\/+$/, '');
    }
    return '';
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // 이전 버전의 브라우저(localStorage) 캐시가 최신 서버 데이터를 덮어쓰지 않도록 정리
  function clearLegacyLocalCaches() {
    const legacyKeys = [
      'daeyoung_site_config',
      'daeyoung_poster_config',
      'daeyoung_poster_mode',
      'daeyoung_curriculum_data',
      'daeyoung_completed_classes',
      'daeyoung_student_quotes'
    ];
    legacyKeys.forEach(k => {
      try { localStorage.removeItem(k); } catch {}
    });
  }

  async function loadAll() {
    const base = getBaseUrl();
    if (!base) return null;
    try {
      const res = await fetch(`${base}/${CLOUD_NODE}.json`, { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data || typeof data !== 'object') return {};
      if (data.siteConfig) global.__CLOUD_SITE_CONFIG = data.siteConfig;
      if (data.posterConfig) global.__CLOUD_POSTER_CONFIG = data.posterConfig;
      return data;
    } catch {
      return null;
    }
  }

  async function loadSection(sectionName) {
    const base = getBaseUrl();
    if (!base) return null;
    try {
      const res = await fetch(`${base}/${CLOUD_NODE}/${encodeURIComponent(sectionName)}.json`, { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (sectionName === 'siteConfig' && data) global.__CLOUD_SITE_CONFIG = data;
      if (sectionName === 'posterConfig' && data) global.__CLOUD_POSTER_CONFIG = data;
      return data;
    } catch {
      return null;
    }
  }

  async function saveSection(sectionName, value) {
    const base = getBaseUrl();
    if (!base) {
      throw new Error('서버 연결 주소(Firebase URL)가 설정되어 있지 않습니다.');
    }
    const res = await fetch(`${base}/${CLOUD_NODE}/${encodeURIComponent(sectionName)}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value)
    });
    if (!res.ok) {
      throw new Error(`서버 저장 실패 (오류 코드 ${res.status})`);
    }
    if (sectionName === 'siteConfig') global.__CLOUD_SITE_CONFIG = value;
    if (sectionName === 'posterConfig') global.__CLOUD_POSTER_CONFIG = value;
    return { ok: true, savedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) };
  }

  async function saveMany(partialObject) {
    const base = getBaseUrl();
    if (!base) {
      throw new Error('서버 연결 주소(Firebase URL)가 설정되어 있지 않습니다.');
    }
    const payload = Object.assign({}, partialObject, { updatedAt: Date.now() });
    const res = await fetch(`${base}/${CLOUD_NODE}.json`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      throw new Error(`서버 저장 실패 (오류 코드 ${res.status})`);
    }
    if (payload.siteConfig) global.__CLOUD_SITE_CONFIG = payload.siteConfig;
    if (payload.posterConfig) global.__CLOUD_POSTER_CONFIG = payload.posterConfig;
    return { ok: true, savedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) };
  }

  function normalizeCurriculumPlan(raw) {
    const fallback = clone(DEFAULT_CURRICULUM_PLAN);
    if (!raw || typeof raw !== 'object') return fallback;
    return {
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : fallback.title,
      summary: typeof raw.summary === 'string' ? raw.summary : fallback.summary,
      items: Array.isArray(raw.items) ? raw.items : fallback.items
    };
  }

  global.DEFAULT_CURRICULUM_PLAN = DEFAULT_CURRICULUM_PLAN;
  global.DaeyoungCloudStore = {
    CLOUD_NODE,
    DEFAULT_CURRICULUM_PLAN,
    getBaseUrl,
    clearLegacyLocalCaches,
    loadAll,
    loadSection,
    saveSection,
    saveMany,
    normalizeCurriculumPlan
  };
})(window);
