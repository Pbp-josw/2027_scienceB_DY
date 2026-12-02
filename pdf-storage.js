/**
 * 대영중학교 과학B — 로컬 PDF 학습지 저장소 (IndexedDB)
 * 교사가 브라우저에서 PDF 파일을 바로 올려 미리보기할 때 사용합니다.
 * 학생 전체 배포 시에는 PDF 파일을 GitHub 저장소의 pdfs/ 폴더에 올리고 경로(pdfs/파일명.pdf)를 연결하세요.
 */

window.DaeyoungPdfStore = (function () {
  const DB_NAME = 'daeyoung_science_pdfs';
  const STORE_NAME = 'pdfs';
  const DB_VERSION = 1;

  function openDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function save(key, file) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        name: file.name,
        type: file.type || 'application/pdf',
        blob: file,
        savedAt: Date.now()
      }, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function load(key) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function remove(key) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  return { save, load, remove };
})();
