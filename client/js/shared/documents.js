/* documents.js: the files doctors upload when they register (licence,
   diploma, ID, certificates).
   localStorage only holds a few MB of text, so the files themselves are kept
   in this browser's IndexedDB (built into every browser, no library); the
   doctor request in the admin state keeps only their details (name, type,
   size, id). Each file record also stores the request id and the doctor's
   user id, so it is only ever shown for that doctor.
   Like the rest of the site there is no server: the files exist only in the
   browser they were uploaded from. */
(() => {
  "use strict";

  const DB_NAME = "tabibi_documents";
  const STORE = "files";
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB is not available in this browser."));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const os = db.createObjectStore(STORE, { keyPath: "id" });
          os.createIndex("requestId", "requestId", { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Could not open document storage."));
      req.onblocked = () => reject(new Error("Document storage is blocked by another tab."));
    });
    dbPromise.catch(() => {
      dbPromise = null;
    });
    return dbPromise;
  }

  function run(mode, fn) {
    return open().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, mode);
          const result = fn(tx.objectStore(STORE));
          tx.oncomplete = () => resolve(result && "result" in result ? result.result : undefined);
          tx.onerror = () => reject(tx.error || new Error("Document storage error."));
          tx.onabort = () => reject(tx.error || new Error("Document storage was aborted (storage full?)."));
        }),
    );
  }

  /* Saves every file in one transaction: either all are stored or none.
     records: [{ id, requestId, ownerUserId, category, label, file }] */
  function saveAll(records) {
    return run("readwrite", (os) => {
      records.forEach((r) => {
        os.put({
          id: r.id,
          requestId: r.requestId,
          ownerUserId: r.ownerUserId,
          category: r.category,
          label: r.label,
          name: r.file.name,
          type: r.file.type || "",
          size: r.file.size,
          uploadedAt: Date.now(),
          blob: r.file,
        });
      });
    });
  }

  function get(id) {
    return run("readonly", (os) => os.get(id));
  }

  function removeAll(ids) {
    return run("readwrite", (os) => ids.forEach((id) => os.delete(id)));
  }

  /* "application/pdf" / "x.pdf" -> "PDF" */
  function fileKind(name, type) {
    const ext = String(name || "").split(".").pop().toLowerCase();
    if (type === "application/pdf" || ext === "pdf") return "PDF";
    if (/^image\//.test(type || "") || ["jpg", "jpeg", "png"].includes(ext)) {
      return ext === "png" ? "PNG image" : "JPG image";
    }
    return ext ? ext.toUpperCase() : "File";
  }

  function formatSize(bytes) {
    const n = Number(bytes) || 0;
    if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(n / 1024))} KB`;
  }

  window.TABIBI_DOCS = { saveAll, get, removeAll, fileKind, formatSize };
})();
