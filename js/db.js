// Small promise wrapper over IndexedDB. Writes resolve only after the
// transaction commits.

// 2 (5 Dec 2026): adds "files", for school reports a parent attaches (PRD I2).
const DB_VERSION = 2;

export class StorageError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "StorageError";
    this.cause = cause;
  }
}

function describe(error) {
  if (error?.name === "QuotaExceededError") {
    return "This device is out of storage space. Free some space, then try again. Nothing was changed.";
  }
  if (error?.name === "VersionError") {
    return "The saved data was written by a newer version of the app. Reload to get the latest version.";
  }
  return "The device could not read or save data. Private browsing can block storage.";
}

export function openDatabase(name, { onClosedElsewhere } = {}) {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new StorageError("This browser cannot store data on the device."));
      return;
    }
    let request;
    try {
      request = indexedDB.open(name, DB_VERSION);
    } catch (err) {
      reject(new StorageError(describe(err), err));
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta");
      if (!db.objectStoreNames.contains("students")) db.createObjectStore("students", { keyPath: "id" });
      if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio");
      if (!db.objectStoreNames.contains("files")) db.createObjectStore("files");
    };
    request.onerror = () => reject(new StorageError(describe(request.error), request.error));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        onClosedElsewhere?.();
      };
      resolve(wrap(db, name));
    };
  });
}

function wrap(db, name) {
  function run(stores, mode, work) {
    return new Promise((resolve, reject) => {
      let tx;
      let result;
      try {
        tx = db.transaction(stores, mode);
        result = work(tx);
      } catch (err) {
        tx?.abort();
        reject(new StorageError(describe(err), err));
        return;
      }
      tx.oncomplete = () => resolve(result?.result);
      tx.onabort = () => reject(new StorageError(describe(tx.error), tx.error));
    });
  }

  return {
    getAll: (store) => run([store], "readonly", (tx) => tx.objectStore(store).getAll()),
    get: (store, key) => run([store], "readonly", (tx) => tx.objectStore(store).get(key)),
    put: (store, value, key) =>
      run([store], "readwrite", (tx) => tx.objectStore(store).put(value, key)),
    // Students, the family record, recordings and report files are written
    // together or not at all. audio and files are lists of { key, value };
    // deleteAudio and deleteFiles are lists of keys.
    saveRecords: ({ students = [], family, audio = [], deleteAudio = [], files = [], deleteFiles = [] }) =>
      run(["students", "meta", "audio", "files"], "readwrite", (tx) => {
        for (const student of students) tx.objectStore("students").put(student);
        if (family) tx.objectStore("meta").put(family, "family");
        for (const { key, value } of audio) tx.objectStore("audio").put(value, key);
        for (const key of deleteAudio) tx.objectStore("audio").delete(key);
        for (const { key, value } of files) tx.objectStore("files").put(value, key);
        for (const key of deleteFiles) tx.objectStore("files").delete(key);
      }),
    destroy: () =>
      new Promise((resolve, reject) => {
        db.close();
        const request = indexedDB.deleteDatabase(name);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(new StorageError(describe(request.error), request.error));
        request.onblocked = () =>
          reject(new StorageError("Close the app's other tabs or windows, then try again."));
      }),
  };
}
