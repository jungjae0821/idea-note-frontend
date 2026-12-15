import type { IdeaRecord } from "./idea";

// 서버 백업은 사용자가 누를 때만 실행한다. 백업 코드가 서버의 x-client-id이므로,
// 코드를 아는 브라우저만 그 백업을 읽거나 지울 수 있다.
const CODE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isBackupCode = (value: string) => CODE.test(value.trim());

type Api = { base: string; code: string; fetcher?: typeof fetch };
async function call(api: Api, path: string, method = "GET", body?: unknown) {
  let response: Response;
  try {
    response = await (api.fetcher ?? fetch)(`${api.base}api/ideas${path}`, {
      method,
      headers: {
        "x-client-id": api.code,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new Error("서버에 연결하지 못했어요. 인터넷 연결을 확인해주세요.");
  }
  return response;
}
async function fail(response: Response): Promise<never> {
  const data = (await response.json().catch(() => null)) as {
    message?: string;
  } | null;
  throw new Error(data?.message || "서버 백업을 처리하지 못했어요.");
}

// 서버에 없는 기록은 만들고, 이미 있으면 제목·본문·저장 여부를 지금 기기의 값으로 맞춘다.
export async function backupAll(api: Api, records: IdeaRecord[]) {
  for (const record of records) {
    let response = await call(api, "", "POST", record);
    if (response.status === 409)
      response = await call(api, `/${record.id}`, "PATCH", {
        title: record.title,
        body: record.body,
        saved: !!record.savedAt,
      });
    if (!response.ok) await fail(response);
  }
  return records.length;
}

export async function fetchBackup(api: Api): Promise<IdeaRecord[]> {
  const found: IdeaRecord[] = [];
  let cursor: string | null = null;
  do {
    const query: string =
      "?limit=100" + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : "");
    const response = await call(api, query);
    if (!response.ok) await fail(response);
    const page = (await response.json()) as {
      ideas: (IdeaRecord & { updatedAt?: string })[];
      nextCursor: string | null;
    };
    // 서버의 updatedAt은 백업한 시각이라 기기의 '직접 수정한 시각'으로 쓰지 않는다.
    for (const { updatedAt: _, ...record } of page.ideas) found.push(record);
    cursor = page.nextCursor;
  } while (cursor);
  return found;
}

export async function deleteBackup(api: Api) {
  const records = await fetchBackup(api);
  for (const record of records) {
    const response = await call(api, `/${record.id}`, "DELETE");
    if (!response.ok && response.status !== 404) await fail(response);
  }
  return records.length;
}
