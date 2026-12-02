/**
 * 대영중학교 과학B — 재사용 가능한 3D 인터랙티브 과학 시뮬레이션 & 타자 여행 엔진
 * 파일명: science-3d-engine.js
 *
 * [목적]
 * - maptyping 스타일의 풀스크린 3D WebGL 과학 시뮬레이션 + 개념 타자/단계 진행 화면을
 *   어떤 과학 단원(화학 반응, 복사 평형, 빅뱅 우주론, 인체 순환계 등)에서도
 *   손쉽게 만들 수 있도록 미리 준비해 둔 공용 3D JS 모듈입니다.
 * - 기존 페이지(index.html, teacher.html 등)에는 영향을 주지 않으며,
 *   추후 3D 수업 HTML을 만들 때 <script src="science-3d-engine.js"></script> 한 줄로 불러다 씁니다.
 *
 * [기본 사용 예시]
 *   const THREE = await Science3DEngine.loadThree();
 *   const scene = Science3DEngine.createScene(document.getElementById('bg3d'), {
 *     legendColors: ['#FFFFFF', '#22C55E', '#3B82F6', '#EF4444', '#94A3B8']
 *   });
 *   scene.setStage({ formation: 'nucleus', accentColor: '#FF6B4A', cameraZ: 28 });
 */

(function (global) {
  'use strict';

  const DEFAULT_THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
  let threeLoadPromise = null;

  /**
   * 1. Three.js 동적 로더 (외부 CDN에서 1회만 로드 — 저장소 용량 절약)
   */
  function loadThree(cdnUrl) {
    if (global.THREE) return Promise.resolve(global.THREE);
    if (threeLoadPromise) return threeLoadPromise;

    threeLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = cdnUrl || DEFAULT_THREE_CDN;
      script.async = true;
      script.onload = () => {
        if (global.THREE) resolve(global.THREE);
        else reject(new Error('Three.js 로드 후 window.THREE를 찾을 수 없습니다.'));
      };
      script.onerror = () => {
        threeLoadPromise = null;
        reject(new Error('Three.js 스크립트 로드에 실패했습니다. 네트워크 연결을 확인하세요.'));
      };
      document.head.appendChild(script);
    });

    return threeLoadPromise;
  }

  /**
   * 2. Web Audio API 초경량 타건음 / 정답 / 단계 전환 사운드 모듈
   */
  function createSoundFX() {
    let ctx = null;
    let enabled = true;

    function ensureContext() {
      if (!enabled) return null;
      if (!ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }

    function tone(freq, durationSec, type, gainVal, delaySec) {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime + (delaySec || 0);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainVal || 0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    }

    return {
      isEnabled: () => enabled,
      setEnabled: (flag) => { enabled = Boolean(flag); },
      playKey: () => tone(520 + Math.random() * 90, 0.045, 'triangle', 0.035, 0),
      playCorrect: () => {
        tone(523.25, 0.14, 'sine', 0.07, 0);
        tone(659.25, 0.16, 'sine', 0.07, 0.07);
        tone(783.99, 0.22, 'sine', 0.08, 0.14);
      },
      playWrong: () => tone(190, 0.14, 'sawtooth', 0.04, 0),
      playComplete: () => {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.28, 'sine', 0.08, i * 0.09));
      }
    };
  }

  /**
   * 3. 3D 입자/에너지 버블 텍스처 생성기 (외부 이미지 파일 불필요)
   */
  function createGlowTexture(THREE, innerColor, outerColor, isBubble) {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const half = size / 2;

    if (isBubble) {
      const grad = g.createRadialGradient(half, half, half * 0.55, half, half, half);
      grad.addColorStop(0, 'rgba(255,255,255,0.02)');
      grad.addColorStop(0.74, outerColor || 'rgba(255,120,80,0.22)');
      grad.addColorStop(0.92, innerColor || 'rgba(255,175,130,0.72)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
    } else {
      const grad = g.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, innerColor || 'rgba(255,255,255,1)');
      grad.addColorStop(0.32, outerColor || 'rgba(255,180,120,0.65)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * 4. 풀스크린 3D 과학 시뮬레이션 씬 생성기 (갤럭시 탭 60fps 최적화)
   *
   * formation 모드 지원:
   * - 'scatter'  : 빅뱅/기체 확산처럼 넓게 흩어진 자유 입자
   * - 'cluster'  : 쿼크·원자 결합처럼 여러 개의 발광 버블 덩어리 형성
   * - 'nucleus'  : 중심핵 주위로 밀집 결합 (원자핵 / 화학 결합)
   * - 'orbit'    : 태양계·전자 궤도·복사 평형처럼 회전 궤도 형성
   * - 'flow'     : 순환계 혈류·에너지 흐름처럼 고리 경로를 따라 이동
   */
  function createScene(containerOrCanvas, options) {
    const THREE = global.THREE;
    if (!THREE) {
      throw new Error('Three.js가 먼저 로드되어야 합니다. Science3DEngine.loadThree()를 호출하세요.');
    }

    const opts = Object.assign({
      backgroundColor: 0x0b0508,
      fogDensity: 0.014,
      bubbleCount: 68,
      particleCount: 280,
      starCount: 700,
      palette: ['#FFFFFF', '#22C55E', '#3B82F6', '#EF4444', '#94A3B8'],
      gridColor: 0x3b1f26
    }, options || {});

    const isCanvas = containerOrCanvas.tagName === 'CANVAS';
    const renderer = new THREE.WebGLRenderer({
      canvas: isCanvas ? containerOrCanvas : undefined,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));

    const host = isCanvas ? (containerOrCanvas.parentElement || document.body) : containerOrCanvas;
    if (!isCanvas) {
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      host.appendChild(renderer.domElement);
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(opts.backgroundColor);
    scene.fog = new THREE.FogExp2(opts.backgroundColor, opts.fogDensity);

    const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
    camera.position.set(0, 4, 34);

    // 3D 원근 그리드
    const grid = new THREE.GridHelper(160, 40, opts.gridColor, opts.gridColor);
    grid.position.y = -18;
    grid.material.transparent = true;
    grid.material.opacity = 0.25;
    scene.add(grid);

    // 배경 성운/미세 입자
    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(opts.starCount * 3);
    for (let i = 0; i < opts.starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 160;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 100;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 160;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffd7c2,
      size: 0.45,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // 발광 에너지 버블 레이어 (스크린샷의 반투명 구형 껍질 느낌)
    const bubbleTexWarm = createGlowTexture(THREE, 'rgba(255,140,100,0.85)', 'rgba(220,70,50,0.22)', true);
    const bubbleTexCool = createGlowTexture(THREE, 'rgba(220,235,255,0.8)', 'rgba(130,170,255,0.18)', true);
    const bubbleGroup = new THREE.Group();
    const bubbles = [];

    for (let i = 0; i < opts.bubbleCount; i++) {
      const mat = new THREE.SpriteMaterial({
        map: i % 3 === 0 ? bubbleTexCool : bubbleTexWarm,
        transparent: true,
        opacity: 0.45 + Math.random() * 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      const scale = 2.6 + Math.random() * 5.8;
      sp.scale.set(scale, scale, 1);

      const basePos = new THREE.Vector3(
        (Math.random() - 0.5) * 62,
        (Math.random() - 0.5) * 38,
        (Math.random() - 0.5) * 56
      );
      sp.position.copy(basePos);
      bubbleGroup.add(sp);
      bubbles.push({
        sprite: sp,
        basePos,
        targetPos: basePos.clone(),
        baseScale: scale,
        phase: Math.random() * Math.PI * 2,
        speed: 0.35 + Math.random() * 0.7
      });
    }
    scene.add(bubbleGroup);

    // 색상 범례 기반 핵심 입자 레이어 (쿼크/양성자/원자/적혈구 등)
    const dotTextures = opts.palette.map(hex => createGlowTexture(THREE, hex, hex, false));
    const particleGroup = new THREE.Group();
    const particles = [];

    for (let i = 0; i < opts.particleCount; i++) {
      const cIdx = i % dotTextures.length;
      const mat = new THREE.SpriteMaterial({
        map: dotTextures[cIdx],
        color: new THREE.Color(opts.palette[cIdx]),
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      const sz = 0.75 + Math.random() * 0.9;
      sp.scale.set(sz, sz, 1);

      const anchor = bubbles[i % bubbles.length];
      const offset = new THREE.Vector3(
        (Math.random() - 0.5) * 2.2,
        (Math.random() - 0.5) * 2.2,
        (Math.random() - 0.5) * 2.2
      );
      sp.position.copy(anchor.basePos).add(offset);
      particleGroup.add(sp);

      particles.push({
        sprite: sp,
        anchor,
        offset,
        orbitRadius: 0.5 + Math.random() * 1.4,
        orbitSpeed: (0.8 + Math.random() * 1.6) * (i % 2 === 0 ? 1 : -1),
        angle: Math.random() * Math.PI * 2
      });
    }
    scene.add(particleGroup);

    // 카메라 제어 (부드러운 드래그 패럴랙스 + 단계별 줌/회전)
    let targetCamZ = 34;
    let targetRotX = 0;
    let targetRotY = 0;
    let pointerDown = false;
    let lastX = 0;
    let lastY = 0;
    let burstEnergy = 0;
    let currentFormation = 'cluster';
    let rafId = null;
    let disposed = false;

    const domEl = renderer.domElement;
    domEl.style.touchAction = 'none';

    const onPointerDown = (e) => {
      pointerDown = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e) => {
      if (pointerDown) {
        targetRotY += (e.clientX - lastX) * 0.005;
        targetRotX = Math.max(-0.7, Math.min(0.7, targetRotX + (e.clientY - lastY) * 0.005));
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };
    const onPointerUp = () => { pointerDown = false; };

    domEl.addEventListener('pointerdown', onPointerDown);
    global.addEventListener('pointermove', onPointerMove);
    global.addEventListener('pointerup', onPointerUp);

    function resize() {
      const w = host.clientWidth || global.innerWidth;
      const h = host.clientHeight || global.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    resize();
    global.addEventListener('resize', resize);

    function updateFormationTargets(formation) {
      currentFormation = formation || 'cluster';
      bubbles.forEach((b, idx) => {
        const t = (idx / bubbles.length) * Math.PI * 2;
        if (currentFormation === 'scatter') {
          b.targetPos.set(
            (Math.random() - 0.5) * 76,
            (Math.random() - 0.5) * 46,
            (Math.random() - 0.5) * 68
          );
        } else if (currentFormation === 'nucleus') {
          const r = 4 + (idx % 6) * 2.4;
          const phi = Math.acos(1 - 2 * ((idx + 0.5) / bubbles.length));
          const theta = Math.PI * (1 + Math.sqrt(5)) * idx;
          b.targetPos.set(
            r * Math.sin(phi) * Math.cos(theta),
            r * Math.cos(phi),
            r * Math.sin(phi) * Math.sin(theta)
          );
        } else if (currentFormation === 'orbit') {
          const ring = 10 + (idx % 4) * 6.5;
          b.targetPos.set(
            Math.cos(t * 2) * ring,
            Math.sin(t * 3) * 4,
            Math.sin(t * 2) * ring
          );
        } else if (currentFormation === 'flow') {
          // 8자 순환 경로 (폐순환 + 온몸순환 등 흐름 시각화)
          const rx = Math.sin(t) * 24;
          const ry = Math.sin(t * 2) * 11;
          const rz = Math.cos(t) * 10;
          b.targetPos.set(rx, ry, rz);
        } else {
          b.targetPos.copy(b.basePos);
        }
      });
    }

    function setStage(stageCfg) {
      const cfg = stageCfg || {};
      if (typeof cfg.cameraZ === 'number') targetCamZ = cfg.cameraZ;
      if (cfg.backgroundColor) {
        const c = new THREE.Color(cfg.backgroundColor);
        scene.background = c;
        scene.fog.color = c;
      }
      if (cfg.formation) updateFormationTargets(cfg.formation);
      burstEnergy = 1.0;
    }

    function triggerPulse() {
      burstEnergy = 0.85;
    }

    const clock = new THREE.Clock();
    function animate() {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      burstEnergy *= 0.93;
      camera.position.z += (targetCamZ - burstEnergy * 3.2 - camera.position.z) * 0.05;

      const autoSpin = elapsed * 0.07;
      bubbleGroup.rotation.y += (autoSpin + targetRotY - bubbleGroup.rotation.y) * 0.05;
      bubbleGroup.rotation.x += (targetRotX - bubbleGroup.rotation.x) * 0.05;
      particleGroup.rotation.copy(bubbleGroup.rotation);
      starField.rotation.y = elapsed * 0.015;

      bubbles.forEach((b) => {
        b.sprite.position.lerp(b.targetPos, 0.04);
        b.sprite.position.y += Math.sin(elapsed * b.speed + b.phase) * 0.025;
        const pulseScale = b.baseScale * (1 + burstEnergy * 0.22 + Math.sin(elapsed * 1.4 + b.phase) * 0.05);
        b.sprite.scale.set(pulseScale, pulseScale, 1);
      });

      particles.forEach((p) => {
        const a = p.angle + elapsed * p.orbitSpeed;
        p.sprite.position.set(
          p.anchor.sprite.position.x + Math.cos(a) * p.orbitRadius,
          p.anchor.sprite.position.y + Math.sin(a * 1.3) * p.orbitRadius * 0.7,
          p.anchor.sprite.position.z + Math.sin(a) * p.orbitRadius
        );
      });

      renderer.render(scene, camera);
    }
    animate();

    return {
      scene,
      camera,
      renderer,
      setStage,
      triggerPulse,
      resize,
      dispose: () => {
        disposed = true;
        if (rafId) cancelAnimationFrame(rafId);
        domEl.removeEventListener('pointerdown', onPointerDown);
        global.removeEventListener('pointermove', onPointerMove);
        global.removeEventListener('pointerup', onPointerUp);
        global.removeEventListener('resize', resize);
        renderer.dispose();
      }
    };
  }

  /**
   * 5. 단계별 과학 개념 타자 여행 컨트롤러 (타/분, 정확도, 콤보, 경과시간)
   */
  function createTypingController(config) {
    const items = Array.isArray(config.items) ? config.items : [];
    const callbacks = config || {};

    let index = 0;
    let combo = 0;
    let totalInputs = 0;
    let correctChars = 0;
    let startTime = null;
    let completed = false;

    function normalize(str) {
      return String(str || '').trim().replace(/\s+/g, ' ');
    }

    function getStats() {
      const elapsedMs = startTime ? (Date.now() - startTime) : 0;
      const mins = Math.max(elapsedMs / 60000, 1 / 60);
      const cpm = startTime ? Math.round((correctChars * 2.4) / mins) : 0;
      const accuracy = totalInputs > 0 ? Math.min(100, Math.round((correctChars / totalInputs) * 100)) : 100;
      return {
        index,
        total: items.length,
        combo,
        cpm,
        accuracy,
        elapsedMs,
        completed,
        prevItem: index > 0 ? items[index - 1] : null,
        currentItem: items[index] || null,
        nextItem: index + 1 < items.length ? items[index + 1] : null
      };
    }

    function submitOrCheck(rawValue, isFinalSubmit) {
      if (completed || !items[index]) return getStats();
      if (!startTime && rawValue.length > 0) startTime = Date.now();

      const typed = normalize(rawValue);
      const target = normalize(items[index].ko);
      if (typed === target) {
        combo += 1;
        correctChars += target.length;
        totalInputs += target.length;
        const matchedItem = items[index];
        index += 1;
        if (index >= items.length) {
          completed = true;
          if (callbacks.onComplete) callbacks.onComplete(getStats());
        } else {
          if (callbacks.onMatch) callbacks.onMatch(matchedItem, getStats());
        }
        return getStats();
      }

      if (isFinalSubmit && typed.length > 0) {
        combo = 0;
        totalInputs += Math.max(1, typed.length);
        if (callbacks.onWrong) callbacks.onWrong(typed, target, getStats());
      }
      return getStats();
    }

    function reset() {
      index = 0;
      combo = 0;
      totalInputs = 0;
      correctChars = 0;
      startTime = null;
      completed = false;
      if (callbacks.onReset) callbacks.onReset(getStats());
      return getStats();
    }

    return {
      getStats,
      submitOrCheck,
      reset
    };
  }

  global.Science3DEngine = {
    version: '1.0.0',
    loadThree,
    createSoundFX,
    createScene,
    createTypingController
  };
})(window);
