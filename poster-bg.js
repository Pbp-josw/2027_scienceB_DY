/**
 * 대영중학교 과학B — 네오 브루탈리즘 타이포그래피 웹 포스터 배경 설정 & 렌더러
 * (웹 교사 편집기에서 자동 반영된 설정)
 */

const DEFAULT_POSTER_CONFIG = {
  "enabled": true,
  "opacity": 0.16,
  "strokeWidth": "3.5px",
  "tiltDeg": -4,
  "baseSpeedSec": 40,
  "ribbonItems": [
    "2027학년도 과학B",
    "대영중학교 3학년",
    "기본 탐구 기능",
    "통합 탐구 기능"
  ],
  "tracks": [
    {
      "direction": "left",
      "speedSec": 36,
      "accent": "#E8004F",
      "symbol": "化",
      "words": [
        "일정 성분비 법칙",
        "CHEMISTRY",
        "발열 · 흡열 반응",
        "한계 반응물",
        "질량 보존",
        "화학 반응식"
      ]
    },
    {
      "direction": "right",
      "speedSec": 42,
      "accent": "#FFB800",
      "symbol": "地",
      "words": [
        "복사 평형",
        "EQUILIBRIUM",
        "전자기파",
        "동적 평형",
        "흑체 복사",
        "열평형"
      ]
    },
    {
      "direction": "left",
      "speedSec": 38,
      "accent": "#5200FF",
      "symbol": "物",
      "words": [
        "원소와 원자",
        "PHYSICS",
        "불꽃 반응",
        "관성의 법칙",
        "알짜힘 F=0",
        "에너지 전환"
      ]
    },
    {
      "direction": "right",
      "speedSec": 44,
      "accent": "#00C896",
      "symbol": "生",
      "words": [
        "생물 다양성",
        "BIOLOGY",
        "항상성",
        "음성 피드백",
        "SCIENCE LAB",
        "대영중학교"
      ]
    },
    {
      "direction": "left",
      "speedSec": 40,
      "accent": "#E8004F",
      "symbol": "★",
      "words": [
        "2027 과학B",
        "NEO-BRUTALISM",
        "탐구 · 해석 · 심화",
        "실험 데이터",
        "마이크로 LMS"
      ]
    }
  ]
};

window.DEFAULT_POSTER_CONFIG = DEFAULT_POSTER_CONFIG;
window.POSTER_CONFIG_STORAGE_KEY = 'daeyoung_poster_config';

(function initPosterBackground() {
  const MODE_STORAGE_KEY = 'daeyoung_poster_mode';
  const CONFIG_STORAGE_KEY = window.POSTER_CONFIG_STORAGE_KEY;
  function loadPosterConfig() {
    const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!saved) return JSON.parse(JSON.stringify(DEFAULT_POSTER_CONFIG));
    try {
      const parsed = JSON.parse(saved);
      return {
        ...JSON.parse(JSON.stringify(DEFAULT_POSTER_CONFIG)),
        ...parsed,
        ribbonItems: Array.isArray(parsed.ribbonItems) && parsed.ribbonItems.length > 0 ? parsed.ribbonItems : DEFAULT_POSTER_CONFIG.ribbonItems,
        tracks: Array.isArray(parsed.tracks) && parsed.tracks.length > 0 ? parsed.tracks : DEFAULT_POSTER_CONFIG.tracks
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULT_POSTER_CONFIG));
    }
  }
  function applyConfigVars(cfg) {
    const s = document.documentElement.style;
    s.setProperty('--poster-opacity', String(cfg.opacity ?? 0.16));
    s.setProperty('--poster-stroke', cfg.strokeWidth || '3.5px');
    s.setProperty('--poster-tilt', (cfg.tiltDeg ?? -4) + 'deg');
    s.setProperty('--poster-speed', (cfg.baseSpeedSec || 40) + 's');
  }
  function buildTopRibbon(cfg) {
    const ex = document.getElementById('posterTopRibbon');
    if (ex) ex.remove();
    const items = (cfg.ribbonItems || []).filter(t => String(t).trim() !== '');
    if (!items.length) return;
    const ribbon = document.createElement('div');
    ribbon.className = 'poster-top-ribbon';
    ribbon.id = 'posterTopRibbon';
    ribbon.setAttribute('aria-hidden', 'true');
    const track = document.createElement('div');
    track.className = 'poster-ribbon-track';
    const mk = () => {
      const g = document.createElement('div');
      g.className = 'poster-ribbon-item';
      items.forEach(t => {
        const l = document.createElement('span');
        l.textContent = t;
        const st = document.createElement('span');
        st.className = 'poster-ribbon-star';
        st.textContent = '★';
        g.appendChild(l);
        g.appendChild(st);
      });
      return g;
    };
    for (let i = 0; i < 4; i++) track.appendChild(mk());
    ribbon.appendChild(track);
    document.body.prepend(ribbon);
  }
  function buildBackgroundTracks(cfg) {
    const ex = document.getElementById('posterTypoBg');
    if (ex) ex.remove();
    const bg = document.createElement('div');
    bg.className = 'poster-typo-bg';
    bg.id = 'posterTypoBg';
    bg.setAttribute('aria-hidden', 'true');
    const grid = document.createElement('div');
    grid.className = 'poster-grid-overlay';
    bg.appendChild(grid);
    const stage = document.createElement('div');
    stage.className = 'poster-tracks-stage';
    (cfg.tracks || []).forEach((tc, rIdx) => {
      const words = (tc.words || []).filter(w => String(w).trim() !== '');
      if (!words.length) return;
      const row = document.createElement('div');
      row.className = 'poster-track-row';
      row.style.setProperty('--track-accent', tc.accent || '#5200FF');
      row.style.setProperty('--row-speed', (tc.speedSec || cfg.baseSpeedSec || 40) + 's');
      const tr = document.createElement('div');
      tr.className = 'poster-track ' + (tc.direction === 'right' ? 'dir-right' : 'dir-left');
      const mk = () => {
        const g = document.createElement('div');
        g.className = 'poster-track-group';
        words.forEach((w, wIdx) => {
          const sp = document.createElement('span');
          sp.className = 'poster-word';
          if ((wIdx + rIdx) % 3 === 1) sp.classList.add('is-accent');
          else if ((wIdx + rIdx) % 5 === 3) sp.classList.add('is-solid');
          sp.textContent = w;
          g.appendChild(sp);
          const sep = document.createElement('span');
          sep.className = 'poster-sep';
          sep.textContent = tc.symbol || '✦';
          g.appendChild(sep);
        });
        return g;
      };
      tr.appendChild(mk());
      tr.appendChild(mk());
      row.appendChild(tr);
      stage.appendChild(row);
    });
    bg.appendChild(stage);
    document.body.prepend(bg);
  }
  function applyPosterMode(isOn, persist) {
    document.body.classList.toggle('poster-mode', isOn);
    const btn = document.getElementById('btnPosterToggle');
    if (btn) {
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      btn.textContent = isOn ? '🎨 포스터 배경 ON' : '🎨 포스터 배경 OFF';
    }
    if (persist) localStorage.setItem(MODE_STORAGE_KEY, isOn ? 'on' : 'off');
  }
  function render() {
    if (document.body && document.body.dataset.posterConfigOnly === 'true') return;
    const cfg = loadPosterConfig();
    applyConfigVars(cfg);
    buildBackgroundTracks(cfg);
    buildTopRibbon(cfg);
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    applyPosterMode(saved ? saved === 'on' : (cfg.enabled !== false), false);
  }
  function bind() {
    const btn = document.getElementById('btnPosterToggle');
    if (!btn || btn.dataset.posterBound) return;
    btn.dataset.posterBound = 'true';
    btn.addEventListener('click', () => applyPosterMode(!document.body.classList.contains('poster-mode'), true));
  }
  window.refreshPosterBackground = render;
  window.addEventListener('storage', (e) => {
    if (e.key === CONFIG_STORAGE_KEY || e.key === MODE_STORAGE_KEY) render();
  });
  function start() {
    if (document.body && document.body.dataset.posterConfigOnly === 'true') return;
    render();
    bind();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
