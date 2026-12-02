
const DB_NAME = "MurabbiRecordingsDB";
const STORE_NAME = "recordings";
const DB_VERSION = 1;

const openDatabase = () => {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB is not supported by this browser."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Could not open recording database."));
  });
};

const save = async (recording) => {
  if (!recording?.id || !recording?.blob) {
    throw new Error("Recording ID or video file is missing.");
  }

  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    store.put(recording);

    transaction.oncomplete = () => {
      db.close();
      resolve(recording);
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error || new Error("Recording could not be saved."));
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error || new Error("Recording save was cancelled."));
    };
  });
};

const getAll = async () => {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => {
      db.close();
      resolve(request.result || []);
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
};

const getById = async (id) => {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(id);

    request.onsuccess = () => {
      db.close();
      resolve(request.result || null);
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
};

const remove = async (id) => {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");

    transaction.objectStore(STORE_NAME).delete(id);

    transaction.oncomplete = () => {
      db.close();
      resolve(true);
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
};

// Recordings owned by one user (all recordings when no email is given), newest first.
const list = async (ownerEmail) => {
  const items = await getAll();
  const email = String(ownerEmail || "").trim().toLowerCase();
  return (items || [])
    .filter((item) => !email || String(item.ownerEmail || "").toLowerCase() === email)
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
};

export const recordingService = {
  save,
  getAll,
  getById,
  get: getById,
  list,
  delete: remove,
};
