/**
 * 대영중학교 과학B — 네오 브루탈리즘 타이포그래피 웹 포스터 배경 설정 & 렌더러
 *
 * [수정 방법]
 * 1) 교사 모드 → [✏️ 전체 텍스트 편집기] (teacher-editor.html)에서 화면으로 바로 수정 가능
 * 2) 또는 아래 DEFAULT_POSTER_CONFIG 값을 직접 수정해 기본값을 영구 변경 가능
 */

const DEFAULT_POSTER_CONFIG = {
  // true: 포스터 타이포그래피 배경 켜기 / false: 원래 오로라 배경으로 되돌리기
  enabled: true,

  // 배경 글씨 진하기 (0.05 ~ 0.35 추천, 숫자가 클수록 선명함)
  opacity: 0.16,

  // 글자 윤곽선 두께 (예: '2.5px', '3.5px', '4px')
  strokeWidth: '3.5px',

  // 포스터 기울기 각도 (0이면 수평, -4면 왼쪽 위로 살짝 기울임)
  tiltDeg: -4,

  // 기본 이동 속도 (초 단위, 숫자가 작을수록 빠르게 움직임)
  baseSpeedSec: 40,

  // 상단 검정 티커 리본에 흐르는 문구
  ribbonItems: [
    '2027학년도 과학B',
    'DAEYOUNG SCIENCE LAB',
    '물리 · 화학 · 생명 · 지구',
    'INTERACTIVE WORKSHEET',
    '손으로 움직이며 탐구하는 과학 실험실'
  ],

  // 배경에서 움직이는 대형 과학 핵심 개념 트랙
  tracks: [
    {
      direction: 'left',
      speedSec: 36,
      accent: '#E8004F',
      symbol: '化',
      words: ['일정 성분비 법칙', 'CHEMISTRY', '발열 · 흡열 반응', '한계 반응물', '질량 보존', '화학 반응식']
    },
    {
      direction: 'right',
      speedSec: 42,
      accent: '#FFB800',
      symbol: '地',
      words: ['복사 평형', 'EQUILIBRIUM', '전자기파', '동적 평형', '흑체 복사', '열평형']
    },
    {
      direction: 'left',
      speedSec: 38,
      accent: '#5200FF',
      symbol: '物',
      words: ['원소와 원자', 'PHYSICS', '불꽃 반응', '관성의 법칙', '알짜힘 F=0', '에너지 전환']
    },
    {
      direction: 'right',
      speedSec: 44,
      accent: '#00C896',
      symbol: '生',
      words: ['생물 다양성', 'BIOLOGY', '항상성', '음성 피드백', 'SCIENCE LAB', '대영중학교']
    },
    {
      direction: 'left',
      speedSec: 40,
      accent: '#E8004F',
      symbol: '★',
      words: ['2027 과학B', 'NEO-BRUTALISM', '탐구 · 해석 · 심화', '실험 데이터', '마이크로 LMS']
    }
  ]
};

// 다른 페이지(teacher-editor.html 등)에서도 기본값 참조 가능하도록 노출
window.DEFAULT_POSTER_CONFIG = DEFAULT_POSTER_CONFIG;
window.POSTER_CONFIG_STORAGE_KEY = 'daeyoung_poster_config';

(function initPosterBackground() {
  let activePosterConfig = JSON.parse(JSON.stringify(DEFAULT_POSTER_CONFIG));

  function mergePosterConfig(incoming) {
    const base = JSON.parse(JSON.stringify(DEFAULT_POSTER_CONFIG));
    if (!incoming || typeof incoming !== 'object') return base;
    return {
      ...base,
      ...incoming,
      ribbonItems: Array.isArray(incoming.ribbonItems) && incoming.ribbonItems.length > 0
        ? incoming.ribbonItems
        : base.ribbonItems,
      tracks: Array.isArray(incoming.tracks) && incoming.tracks.length > 0
        ? incoming.tracks
        : base.tracks
    };
  }

  function applyConfigVars(cfg) {
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--poster-opacity', String(cfg.opacity ?? 0.16));
    rootStyle.setProperty('--poster-stroke', cfg.strokeWidth || '3.5px');
    rootStyle.setProperty('--poster-tilt', `${cfg.tiltDeg ?? -4}deg`);
    rootStyle.setProperty('--poster-speed', `${cfg.baseSpeedSec || 40}s`);
  }

  // 1. 상단 포스터 티커 리본 생성/갱신
  function buildTopRibbon(cfg) {
    const existing = document.getElementById('posterTopRibbon');
    if (existing) existing.remove();

    const ribbon = document.createElement('div');
    ribbon.className = 'poster-top-ribbon';
    ribbon.id = 'posterTopRibbon';
    ribbon.setAttribute('aria-hidden', 'true');

    const track = document.createElement('div');
    track.className = 'poster-ribbon-track';

    const items = (cfg.ribbonItems || []).filter(t => String(t).trim() !== '');
    if (items.length === 0) return;

    const createGroup = () => {
      const group = document.createElement('div');
      group.className = 'poster-ribbon-item';
      items.forEach((text) => {
        const label = document.createElement('span');
        label.textContent = text;
        const star = document.createElement('span');
        star.className = 'poster-ribbon-star';
        star.textContent = '★';
        group.appendChild(label);
        group.appendChild(star);
      });
      return group;
    };

    for (let i = 0; i < 4; i++) {
      track.appendChild(createGroup());
    }
    ribbon.appendChild(track);
    document.body.prepend(ribbon);
  }

  // 2. 배경 대형 윤곽선 타이포그래피 트랙 생성/갱신
  function buildBackgroundTracks(cfg) {
    const existing = document.getElementById('posterTypoBg');
    if (existing) existing.remove();

    const bg = document.createElement('div');
    bg.className = 'poster-typo-bg';
    bg.id = 'posterTypoBg';
    bg.setAttribute('aria-hidden', 'true');

    const gridOverlay = document.createElement('div');
    gridOverlay.className = 'poster-grid-overlay';
    bg.appendChild(gridOverlay);

    const stage = document.createElement('div');
    stage.className = 'poster-tracks-stage';

    (cfg.tracks || []).forEach((trackCfg, rowIndex) => {
      const words = (trackCfg.words || []).filter(w => String(w).trim() !== '');
      if (words.length === 0) return;

      const row = document.createElement('div');
      row.className = 'poster-track-row';
      row.style.setProperty('--track-accent', trackCfg.accent || '#5200FF');
      row.style.setProperty('--row-speed', `${trackCfg.speedSec || cfg.baseSpeedSec || 40}s`);

      const track = document.createElement('div');
      track.className = `poster-track ${trackCfg.direction === 'right' ? 'dir-right' : 'dir-left'}`;

      const createWordGroup = () => {
        const group = document.createElement('div');
        group.className = 'poster-track-group';

        words.forEach((word, wIdx) => {
          const span = document.createElement('span');
          span.className = 'poster-word';
          if ((wIdx + rowIndex) % 3 === 1) {
            span.classList.add('is-accent');
          } else if ((wIdx + rowIndex) % 5 === 3) {
            span.classList.add('is-solid');
          }
          span.textContent = word;
          group.appendChild(span);

          const sep = document.createElement('span');
          sep.className = 'poster-sep';
          sep.textContent = trackCfg.symbol || '✦';
          group.appendChild(sep);
        });

        return group;
      };

      track.appendChild(createWordGroup());
      track.appendChild(createWordGroup());

      row.appendChild(track);
      stage.appendChild(row);
    });

    bg.appendChild(stage);
    document.body.prepend(bg);
  }

  // 3. 상태 반영 및 버튼 라벨 업데이트
  function applyPosterMode(isOn, persistToCloud) {
    document.body.classList.toggle('poster-mode', isOn);
    activePosterConfig.enabled = isOn;
    const btn = document.getElementById('btnPosterToggle');
    if (btn) {
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      btn.textContent = isOn ? '🎨 포스터 배경 ON' : '🎨 포스터 배경 OFF';
    }
    if (persistToCloud && document.body.classList.contains('is-teacher-mode') && window.DaeyoungCloudStore) {
      window.DaeyoungCloudStore.saveSection('posterConfig', activePosterConfig).catch(() => {});
    }
  }

  function renderPosterWithConfig(incoming) {
    if (document.body && document.body.dataset.posterConfigOnly === 'true') return;
    activePosterConfig = mergePosterConfig(incoming || window.__CLOUD_POSTER_CONFIG);
    applyConfigVars(activePosterConfig);
    buildBackgroundTracks(activePosterConfig);
    buildTopRibbon(activePosterConfig);
    applyPosterMode(activePosterConfig.enabled !== false, false);
  }

  async function syncPosterFromCloud() {
    if (document.body && document.body.dataset.posterConfigOnly === 'true') return;
    if (!window.DaeyoungCloudStore) return;
    const cloudPoster = await window.DaeyoungCloudStore.loadSection('posterConfig');
    if (cloudPoster && typeof cloudPoster === 'object') {
      renderPosterWithConfig(cloudPoster);
    }
  }

  function bindToggleButton() {
    const btn = document.getElementById('btnPosterToggle');
    if (!btn || btn.dataset.posterBound) return;
    btn.dataset.posterBound = 'true';
    btn.addEventListener('click', () => {
      const next = !document.body.classList.contains('poster-mode');
      applyPosterMode(next, true);
    });
  }

  function start() {
    if (document.body && document.body.dataset.posterConfigOnly === 'true') return;
    renderPosterWithConfig(window.__CLOUD_POSTER_CONFIG);
    bindToggleButton();
    syncPosterFromCloud();
  }

  window.refreshPosterBackground = renderPosterWithConfig;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
