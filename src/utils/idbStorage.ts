import { AppData } from "../types";
import { getInitialAppData } from "./documentUtils";

const DB_NAME = "accounter_fop_db";
const DB_VERSION = 1;
const STORE_NAME = "app_data_store";
const DATA_KEY = "current_app_data";
const LOCAL_STORAGE_BACKUP_KEY = "fop_doc_app_data_v1";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      return reject(new Error("IndexedDB is not supported in this browser"));
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Gets data from IndexedDB
 */
export async function getFromIndexedDB(): Promise<AppData | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const transaction = db.transaction([STORE_NAME], "readonly");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(DATA_KEY);

      request.onsuccess = () => {
        const data = request.result;
        if (data && data.fopDetails && data.counterparties && data.documents) {
          resolve(data);
        } else {
          resolve(null);
        }
      };

      request.onerror = () => {
        resolve(null);
      };
    });
  } catch (err) {
    console.warn("IndexedDB read error:", err);
    return null;
  }
}

/**
 * Saves data to IndexedDB
 */
export async function saveToIndexedDB(data: AppData): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(data, DATA_KEY);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn("IndexedDB write error:", err);
  }
}

/**
 * Loads data: First checks IndexedDB.
 * If empty, automatically migrates existing data from localStorage.
 * If both empty, returns initial template data.
 */
export async function loadAppData(): Promise<AppData> {
  // 1. Check IndexedDB
  const idbData = await getFromIndexedDB();
  if (idbData) {
    return idbData;
  }

  // 2. Migration from localStorage if IndexedDB is empty
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_BACKUP_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.fopDetails && parsed.counterparties && parsed.documents) {
        console.log("Migrating data from localStorage to IndexedDB...");
        await saveToIndexedDB(parsed);
        return parsed;
      }
    }
  } catch (e) {
    console.error("LocalStorage migration error:", e);
  }

  // 3. Default initial data
  const initial = getInitialAppData();
  await saveToIndexedDB(initial);
  return initial;
}

/**
 * Synchronous initial state helper (for fast React first render before async IDB resolves)
 */
export function getInitialSyncState(): AppData {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_BACKUP_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.fopDetails && parsed.counterparties && parsed.documents) {
        return parsed;
      }
    }
  } catch (e) {
    // Ignore
  }
  return getInitialAppData();
}

/**
 * Saves data to both IndexedDB and localStorage (for double reliability)
 */
export async function persistAppData(data: AppData): Promise<void> {
  // Save to IndexedDB (main reliable storage)
  await saveToIndexedDB(data);

  // Also sync to localStorage as secondary backup
  try {
    localStorage.setItem(LOCAL_STORAGE_BACKUP_KEY, JSON.stringify(data));
  } catch (e) {
    // LocalStorage quota might be exceeded if many documents, which is fine since IndexedDB has it
  }
}

export async function fetchServerData(): Promise<{ available: boolean; data: AppData | null }> {
  try {
    const res = await fetch("/api/data", { cache: "no-store" });
    if (!res.ok) return { available: false, data: null };
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return { available: false, data: null };
    const json = await res.json();
    if (json?.exists && json?.data?.fopDetails && Array.isArray(json.data.counterparties) && Array.isArray(json.data.documents)) {
      return { available: true, data: json.data as AppData };
    }
    return { available: true, data: null };
  } catch {
    return { available: false, data: null };
  }
}

export async function saveServerData(data: AppData): Promise<boolean> {
  try {
    const res = await fetch("/api/data", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
