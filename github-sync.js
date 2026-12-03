/**
 * 대영중학교 과학B — 브라우저 → GitHub 저장소 직접 푸시(자동 반영) 모듈
 * 파일명: github-sync.js
 *
 * [보안 안내]
 * - GitHub 개인 토큰(PAT)은 교사 브라우저의 localStorage(daeyoung_github_sync_config)에만 보관됩니다.
 * - site-config.js, poster-bg.js, curriculum.json 및 백업 파일에는 토큰이 절대 포함되지 않습니다.
 * - GitHub Git Data API를 사용해 수정한 설정 파일들을 1개의 깔끔한 커밋으로 원자적 반영합니다.
 */

(function (global) {
  'use strict';

  const GITHUB_SYNC_KEY = 'daeyoung_github_sync_config';
  const DEFAULT_GITHUB_SYNC = {
    owner: 'Pbp-josw',
    repo: '2027_scienceB_DY',
    branch: 'main',
    token: '',
    autoPushOnSave: false
  };

  function loadConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(GITHUB_SYNC_KEY) || '{}');
      return {
        owner: (saved.owner || DEFAULT_GITHUB_SYNC.owner).trim(),
        repo: (saved.repo || DEFAULT_GITHUB_SYNC.repo).trim(),
        branch: (saved.branch || DEFAULT_GITHUB_SYNC.branch).trim(),
        token: (saved.token || '').trim(),
        autoPushOnSave: Boolean(saved.autoPushOnSave)
      };
    } catch {
      return { ...DEFAULT_GITHUB_SYNC };
    }
  }

  function saveConfig(next) {
    const cur = loadConfig();
    const merged = {
      owner: ((next && next.owner) !== undefined ? String(next.owner) : cur.owner).trim() || DEFAULT_GITHUB_SYNC.owner,
      repo: ((next && next.repo) !== undefined ? String(next.repo) : cur.repo).trim() || DEFAULT_GITHUB_SYNC.repo,
      branch: ((next && next.branch) !== undefined ? String(next.branch) : cur.branch).trim() || DEFAULT_GITHUB_SYNC.branch,
      token: ((next && next.token) !== undefined ? String(next.token) : cur.token).trim(),
      autoPushOnSave: (next && next.autoPushOnSave !== undefined) ? Boolean(next.autoPushOnSave) : cur.autoPushOnSave
    };
    localStorage.setItem(GITHUB_SYNC_KEY, JSON.stringify(merged));
    return merged;
  }

  function clearToken() {
    return saveConfig({ token: '', autoPushOnSave: false });
  }

  function buildSiteConfigJs(siteState) {
    const clean = JSON.parse(JSON.stringify(siteState || {}));
    if (typeof clean.firebaseDbUrl === 'string') {
      clean.firebaseDbUrl = clean.firebaseDbUrl.trim().replace(/\/+$/, '');
    }
    return `/**
 * 대영중학교 과학B — 사이트 전역 텍스트 기본 설정
 * (웹 교사 편집기에서 자동 반영된 설정)
 */

const DEFAULT_SITE_CONFIG = ${JSON.stringify(clean, null, 2)};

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
        ? parsed.firebaseDbUrl.trim().replace(/\\/+$/, '')
        : (fallback.firebaseDbUrl || '').trim().replace(/\\/+$/, ''),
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
      return syncCfg.firebaseDbUrl.trim().replace(/\\/+$/, '');
    }
  } catch (e) {}
  const cfg = window.loadSiteConfig ? window.loadSiteConfig() : DEFAULT_SITE_CONFIG;
  return String((cfg && cfg.firebaseDbUrl) || DEFAULT_SITE_CONFIG.firebaseDbUrl || '').trim().replace(/\\/+$/, '');
};
`;
  }

  function buildPosterBgJs(posterState) {
    const configJson = JSON.stringify(posterState || {}, null, 2);
    return `/**
 * 대영중학교 과학B — 네오 브루탈리즘 타이포그래피 웹 포스터 배경 설정 & 렌더러
 * (웹 교사 편집기에서 자동 반영된 설정)
 */

const DEFAULT_POSTER_CONFIG = ${configJson};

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
`;
  }

  async function ghRequest(url, token, options) {
    const opts = options || {};
    const headers = Object.assign({
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Authorization': `Bearer ${token}`
    }, opts.headers || {});
    if (opts.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(url, {
      method: opts.method || 'GET',
      headers,
      body: opts.body,
      cache: 'no-store'
    });

    let data = null;
    try { data = await res.json(); } catch {}

    if (!res.ok) {
      let hint = (data && data.message) ? data.message : `HTTP ${res.status}`;
      if (res.status === 401) {
        hint = '토큰이 올바르지 않거나 만료되었습니다. GitHub 토큰을 다시 확인해 주세요.';
      } else if (res.status === 403) {
        hint = '저장소 쓰기 권한(Contents: Read and write)이 부족합니다. 토큰 권한을 확인해 주세요.';
      } else if (res.status === 404) {
        hint = '저장소 또는 브랜치를 찾을 수 없습니다. 소유자/저장소명/브랜치와 토큰 저장소 범위를 확인해 주세요.';
      } else if (res.status === 422) {
        hint = '브랜치가 방금 변경되었습니다. 잠시 후 다시 시도해 주세요.';
      }
      const err = new Error(hint);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function testConnection(overrideCfg) {
    const cfg = Object.assign(loadConfig(), overrideCfg || {});
    if (!cfg.token) {
      throw new Error('먼저 GitHub 개인 토큰(PAT)을 입력해 주세요.');
    }
    const base = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
    const repoInfo = await ghRequest(base, cfg.token);
    if (repoInfo && repoInfo.permissions && repoInfo.permissions.push === false) {
      throw new Error('읽기 전용 토큰입니다. GitHub 토큰 설정에서 Contents 권한을 [Read and write]로 켜주세요.');
    }
    const refInfo = await ghRequest(`${base}/git/ref/heads/${encodeURIComponent(cfg.branch)}`, cfg.token);
    return {
      ok: true,
      fullName: repoInfo.full_name || `${cfg.owner}/${cfg.repo}`,
      branch: cfg.branch,
      headSha: refInfo && refInfo.object ? refInfo.object.sha : ''
    };
  }

  async function pushFiles(files, commitMessage, overrideCfg) {
    const cfg = Object.assign(loadConfig(), overrideCfg || {});
    if (!cfg.token) {
      throw new Error('GitHub 토큰이 설정되어 있지 않습니다. [교사 편집기 → 백업 & GitHub 연동] 탭에서 토큰을 1회 입력해 주세요.');
    }
    if (!Array.isArray(files) || files.length === 0) {
      throw new Error('푸시할 파일이 없습니다.');
    }

    const base = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;

    // 1. 최신 브랜치 HEAD 커밋 조회
    const refData = await ghRequest(`${base}/git/ref/heads/${encodeURIComponent(cfg.branch)}`, cfg.token);
    const headSha = refData.object.sha;

    // 2. HEAD 커밋의 트리 SHA 조회
    const commitData = await ghRequest(`${base}/git/commits/${headSha}`, cfg.token);
    const baseTreeSha = commitData.tree.sha;

    // 3. 수정된 파일들을 기존 트리 위에 얹은 새 트리 생성 (UTF-8 원문 직접 전송)
    const treeEntries = files.map(f => ({
      path: f.path,
      mode: '100644',
      type: 'blob',
      content: String(f.content)
    }));
    const newTree = await ghRequest(`${base}/git/trees`, cfg.token, {
      method: 'POST',
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: treeEntries
      })
    });

    // 4. 새 커밋 생성
    const now = new Date();
    const timeStamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const finalMsg = commitMessage || `chore: update settings via teacher web editor (${timeStamp})`;
    const newCommit = await ghRequest(`${base}/git/commits`, cfg.token, {
      method: 'POST',
      body: JSON.stringify({
        message: finalMsg,
        tree: newTree.sha,
        parents: [headSha]
      })
    });

    // 5. 브랜치 포인터를 새 커밋으로 이동
    await ghRequest(`${base}/git/refs/heads/${encodeURIComponent(cfg.branch)}`, cfg.token, {
      method: 'PATCH',
      body: JSON.stringify({
        sha: newCommit.sha,
        force: false
      })
    });

    return {
      ok: true,
      sha: newCommit.sha,
      shortSha: newCommit.sha.slice(0, 7),
      commitUrl: `https://github.com/${cfg.owner}/${cfg.repo}/commit/${newCommit.sha}`,
      fileCount: files.length
    };
  }

  global.DaeyoungGitHubSync = {
    STORAGE_KEY: GITHUB_SYNC_KEY,
    DEFAULT_CONFIG: DEFAULT_GITHUB_SYNC,
    loadConfig,
    saveConfig,
    clearToken,
    buildSiteConfigJs,
    buildPosterBgJs,
    testConnection,
    pushFiles
  };
})(window);
