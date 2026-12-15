import type { IdeaRecord } from "./idea";
const DB = "idea-note";
async function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("records", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        new Error(
          "기기 저장소를 열 수 없어요. 브라우저의 저장 권한을 확인해주세요.",
        ),
      );
    request.onblocked = () =>
      reject(new Error("다른 탭을 닫고 다시 시도해주세요."));
  });
}
export async function listHistory(): Promise<IdeaRecord[]> {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("records", "readonly");
      const request = tx.objectStore("records").getAll();
      tx.oncomplete = () =>
        resolve(
          (request.result as IdeaRecord[]).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt),
          ),
        );
      tx.onerror = () =>
        reject(new Error("기록을 읽지 못했어요. 다시 시도해주세요."));
    });
  } finally {
    db.close();
  }
}
export async function putRecord(
  record: IdeaRecord,
  save = false,
): Promise<IdeaRecord> {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("records", "readwrite");
      const store = tx.objectStore("records");
      const request = store.get(record.id);
      let next = record;
      request.onsuccess = () => {
        const existing = request.result as IdeaRecord | undefined;
        // 다른 탭에서 고친 내용과 저장 표시를 오래된 화면의 값으로 덮어쓰지 않는다.
        const base = existing ?? record;
        next = {
          ...base,
          savedAt: base.savedAt || (save ? new Date().toISOString() : null),
        };
        store.put(next);
      };
      tx.oncomplete = () => resolve(next);
      tx.onerror = tx.onabort = () =>
        reject(
          new Error(
            "기기에 저장하지 못했어요. 현재 결과는 유지됩니다. 저장 공간과 권한을 확인한 뒤 다시 시도해주세요.",
          ),
        );
    });
  } finally {
    db.close();
  }
}
async function write<T>(
  message: string,
  run: (store: IDBObjectStore, done: (value: T) => void) => void,
): Promise<T> {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("records", "readwrite");
      let value: T | undefined;
      run(tx.objectStore("records"), (v) => (value = v));
      tx.oncomplete = () =>
        value === undefined
          ? reject(
              new Error("아이디어를 찾을 수 없어요. 다른 탭에서 지웠을 수 있어요."),
            )
          : resolve(value);
      tx.onerror = tx.onabort = () => reject(new Error(message));
    });
  } finally {
    db.close();
  }
}
export type RecordPatch = { title?: string; body?: string; saved?: boolean };
export const MAX_TITLE = 200;
export const MAX_BODY = 10000;
export async function updateRecord(
  id: string,
  patch: RecordPatch,
): Promise<IdeaRecord> {
  const title = patch.title?.trim(),
    body = patch.body?.trim();
  if (title === "" || body === "")
    throw new Error("제목과 본문을 모두 입력해주세요.");
  if ((title?.length ?? 0) > MAX_TITLE || (body?.length ?? 0) > MAX_BODY)
    throw new Error("제목은 200자, 본문은 10,000자까지 쓸 수 있어요.");
  return write(
    "기기에서 수정하지 못했어요. 다시 시도해주세요.",
    (store, done) => {
      const request = store.get(id);
      request.onsuccess = () => {
        const old = request.result as IdeaRecord | undefined;
        if (!old) return;
        const now = new Date().toISOString();
        const next: IdeaRecord = {
          ...old,
          title: title ?? old.title,
          body: body ?? old.body,
          savedAt:
            patch.saved === undefined
              ? old.savedAt
              : patch.saved
                ? old.savedAt || now
                : null,
        };
        if (next.title !== old.title || next.body !== old.body)
          next.updatedAt = now;
        store.put(next);
        done(next);
      };
    },
  );
}
export async function deleteRecord(id: string): Promise<void> {
  await write<true>(
    "기기에서 지우지 못했어요. 다시 시도해주세요.",
    (store, done) => {
      store.delete(id);
      done(true);
    },
  );
}
// 가져오기: 기기에 없는 기록만 추가하고, 이미 있는 기록은 바꾸지 않는다.
export async function addMissing(records: IdeaRecord[]): Promise<number> {
  return write(
    "가져온 아이디어를 기기에 저장하지 못했어요. 다시 시도해주세요.",
    (store, done) => {
      let added = 0;
      done(0);
      for (const record of records) {
        const request = store.get(record.id);
        request.onsuccess = () => {
          if (request.result) return;
          store.put(record);
          done(++added);
        };
      }
    },
  );
}
