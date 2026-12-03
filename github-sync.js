/**
 * 대영중학교 과학B — 웹 수정 내용 온라인 자동 반영 모듈
 * 파일명: github-sync.js
 *
 * [보안 안내]
 * - 온라인 반영 열쇠(비밀키)는 교사 브라우저 내부에만 안전하게 저장됩니다.
 * - 학생 화면·설정 파일·백업 파일에는 비밀키가 절대 포함되지 않습니다.
 */

(function (global) {
  'use strict';

  const GITHUB_SYNC_KEY = 'daeyoung_github_sync_config';
  const DEFAULT_GITHUB_SYNC = {
    owner: 'Pbp-josw',
    repo: '2027_scienceB_DY',
    branch: 'main',
    token: '',
    autoPushOnSave: true
  };

  function loadConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(GITHUB_SYNC_KEY) || '{}');
      return {
        owner: (saved.owner || DEFAULT_GITHUB_SYNC.owner).trim(),
        repo: (saved.repo || DEFAULT_GITHUB_SYNC.repo).trim(),
        branch: (saved.branch || DEFAULT_GITHUB_SYNC.branch).trim(),
        token: (saved.token || '').trim(),
        autoPushOnSave: saved.autoPushOnSave === undefined ? DEFAULT_GITHUB_SYNC.autoPushOnSave : Boolean(saved.autoPushOnSave)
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

  function hasToken() {
    return Boolean(loadConfig().token);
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
  const fallback = JSON.parse(JSON.stringify(DEFAULT_SITE_CONFIG));
  const cloud = window.__CLOUD_SITE_CONFIG;
  if (!cloud || typeof cloud !== 'object') return fallback;
  return {
    ...fallback,
    ...cloud,
    firebaseDbUrl: typeof cloud.firebaseDbUrl === 'string' && cloud.firebaseDbUrl.trim()
      ? cloud.firebaseDbUrl.trim().replace(/\\/+$/, '')
      : (fallback.firebaseDbUrl || '').trim().replace(/\\/+$/, ''),
    stamps: Array.isArray(cloud.stamps) && cloud.stamps.length > 0 ? cloud.stamps : fallback.stamps,
    quotes: Array.isArray(cloud.quotes) && cloud.quotes.length > 0 ? cloud.quotes : fallback.quotes
  };
};

window.getFirebaseDbUrl = function getFirebaseDbUrl() {
  const cloud = window.__CLOUD_SITE_CONFIG;
  if (cloud && typeof cloud.firebaseDbUrl === 'string' && cloud.firebaseDbUrl.trim()) {
    return cloud.firebaseDbUrl.trim().replace(/\\/+$/, '');
  }
  return String(DEFAULT_SITE_CONFIG.firebaseDbUrl || '').trim().replace(/\\/+$/, '');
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
  let activePosterConfig = JSON.parse(JSON.stringify(DEFAULT_POSTER_CONFIG));
  function mergePosterConfig(incoming) {
    const base = JSON.parse(JSON.stringify(DEFAULT_POSTER_CONFIG));
    if (!incoming || typeof incoming !== 'object') return base;
    return {
      ...base,
      ...incoming,
      ribbonItems: Array.isArray(incoming.ribbonItems) && incoming.ribbonItems.length > 0 ? incoming.ribbonItems : base.ribbonItems,
      tracks: Array.isArray(incoming.tracks) && incoming.tracks.length > 0 ? incoming.tracks : base.tracks
    };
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
    if (cloudPoster && typeof cloudPoster === 'object') renderPosterWithConfig(cloudPoster);
  }
  function bindToggleButton() {
    const btn = document.getElementById('btnPosterToggle');
    if (!btn || btn.dataset.posterBound) return;
    btn.dataset.posterBound = 'true';
    btn.addEventListener('click', () => applyPosterMode(!document.body.classList.contains('poster-mode'), true));
  }
  window.refreshPosterBackground = renderPosterWithConfig;
  function start() {
    if (document.body && document.body.dataset.posterConfigOnly === 'true') return;
    renderPosterWithConfig(window.__CLOUD_POSTER_CONFIG);
    bindToggleButton();
    syncPosterFromCloud();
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
      let hint = (data && data.message) ? data.message : `오류 코드 ${res.status}`;
      if (res.status === 401) {
        hint = '온라인 반영 열쇠가 올바르지 않거나 만료되었습니다. 비밀키를 다시 확인해 주세요.';
      } else if (res.status === 403) {
        hint = '파일 저장 권한이 꺼져 있습니다. 발급 시 파일 읽기/쓰기 권한을 켜주세요.';
      } else if (res.status === 404) {
        hint = '연결할 사이트 주소를 찾을 수 없습니다. 아이디와 사이트 폴더 이름을 확인해 주세요.';
      } else if (res.status === 422) {
        hint = '방금 다른 변경 사항이 반영되었습니다. 1초 뒤 다시 눌러 주세요.';
      }
      const err = new Error(hint);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function encodePathSegments(filePath) {
    return String(filePath || '')
      .split('/')
      .filter(Boolean)
      .map(seg => encodeURIComponent(seg))
      .join('/');
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = () => reject(new Error('파일을 읽는 중 오류가 발생했습니다.'));
      reader.readAsDataURL(blob);
    });
  }

  async function testConnection(overrideCfg) {
    const cfg = Object.assign(loadConfig(), overrideCfg || {});
    if (!cfg.token) {
      throw new Error('먼저 온라인 반영 열쇠(비밀키)를 입력해 주세요.');
    }
    const base = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
    const repoInfo = await ghRequest(base, cfg.token);
    if (repoInfo && repoInfo.permissions && repoInfo.permissions.push === false) {
      throw new Error('읽기 전용 열쇠입니다. 파일 쓰기 권한이 켜진 열쇠를 사용해 주세요.');
    }
    const refInfo = await ghRequest(`${base}/git/ref/heads/${encodeURIComponent(cfg.branch)}`, cfg.token);
    return {
      ok: true,
      fullName: repoInfo.full_name || `${cfg.owner}/${cfg.repo}`,
      branch: cfg.branch,
      headSha: refInfo && refInfo.object ? refInfo.object.sha : ''
    };
  }

  function formatNowLabel() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  async function pushFiles(files, commitMessage, overrideCfg) {
    const cfg = Object.assign(loadConfig(), overrideCfg || {});
    if (!cfg.token) {
      throw new Error('온라인 반영 열쇠가 아직 등록되지 않았습니다. [전체 텍스트 편집기 → 온라인 반영 & 백업]에서 열쇠를 1회 입력해 주세요.');
    }
    if (!Array.isArray(files) || files.length === 0) {
      throw new Error('반영할 파일이 없습니다.');
    }

    const base = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;

    // 1. 최신 상태 기준점 조회
    const refData = await ghRequest(`${base}/git/ref/heads/${encodeURIComponent(cfg.branch)}`, cfg.token);
    const headSha = refData.object.sha;

    // 2. 기존 파일 목록 기준 트리 조회
    const commitData = await ghRequest(`${base}/git/commits/${headSha}`, cfg.token);
    const baseTreeSha = commitData.tree.sha;

    // 3. 수정된 파일들 묶어서 새 트리 생성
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

    // 4. 변경 기록 생성
    const finalMsg = commitMessage || `update: teacher web update (${formatNowLabel()})`;
    const newCommit = await ghRequest(`${base}/git/commits`, cfg.token, {
      method: 'POST',
      body: JSON.stringify({
        message: finalMsg,
        tree: newTree.sha,
        parents: [headSha]
      })
    });

    // 5. 웹사이트 최신 버전에 반영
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
      savedTime: formatNowLabel(),
      fileCount: files.length
    };
  }

  // PDF 등 이진(바이너리) 파일 1개를 온라인 폴더(pdfs/ 등)에 바로 업로드
  async function pushBinaryFile(filePath, fileOrBlob, commitMessage, overrideCfg) {
    const cfg = Object.assign(loadConfig(), overrideCfg || {});
    if (!cfg.token) {
      throw new Error('온라인 반영 열쇠가 아직 등록되지 않았습니다.');
    }
    const base = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
    const encodedPath = encodePathSegments(filePath);
    const endpoint = `${base}/contents/${encodedPath}`;

    // 같은 이름 파일이 이미 있으면 덮어쓰기용 기존 식별자 조회
    let existingSha = undefined;
    try {
      const checkRes = await fetch(`${endpoint}?ref=${encodeURIComponent(cfg.branch)}`, {
        headers: {
          'Accept': 'application/vnd.github+json',
          'Authorization': `Bearer ${cfg.token}`
        },
        cache: 'no-store'
      });
      if (checkRes.ok) {
        const info = await checkRes.json();
        if (info && info.sha) existingSha = info.sha;
      }
    } catch {}

    const base64Content = await blobToBase64(fileOrBlob);
    const bodyObj = {
      message: commitMessage || `upload: ${filePath} (${formatNowLabel()})`,
      content: base64Content,
      branch: cfg.branch
    };
    if (existingSha) bodyObj.sha = existingSha;

    const result = await ghRequest(endpoint, cfg.token, {
      method: 'PUT',
      body: JSON.stringify(bodyObj)
    });

    return {
      ok: true,
      path: filePath,
      savedTime: formatNowLabel(),
      sha: result && result.commit ? result.commit.sha : ''
    };
  }

  // 현재 브라우저의 학생 명언 / 반별 진도 데이터 안전하게 읽기
  function readLocalQuotesJson() {
    try {
      const arr = JSON.parse(localStorage.getItem('daeyoung_student_quotes') || '[]');
      return JSON.stringify(Array.isArray(arr) ? arr : [], null, 2) + '\n';
    } catch {
      return '[]\n';
    }
  }

  function readLocalClassProgressJson() {
    try {
      const obj = JSON.parse(localStorage.getItem('daeyoung_completed_classes') || '{}');
      return JSON.stringify(obj && typeof obj === 'object' ? obj : {}, null, 2) + '\n';
    } catch {
      return '{}\n';
    }
  }

  global.DaeyoungGitHubSync = {
    STORAGE_KEY: GITHUB_SYNC_KEY,
    DEFAULT_CONFIG: DEFAULT_GITHUB_SYNC,
    loadConfig,
    saveConfig,
    clearToken,
    hasToken,
    buildSiteConfigJs,
    buildPosterBgJs,
    readLocalQuotesJson,
    readLocalClassProgressJson,
    testConnection,
    pushFiles,
    pushBinaryFile
  };
})(window);
