import test from "node:test";
import assert from "node:assert/strict";
import { backupAll, deleteBackup, fetchBackup, isBackupCode } from "../src/lib/backup.ts";

// 백엔드 /api/ideas와 같은 응답 규칙(409 중복, 커서 페이지)을 따르는 메모리 서버
function server(pageSize = 2) {
  const rows = new Map();
  const fetcher = async (url, { method, headers, body }) => {
    const { pathname, searchParams } = new URL(url, "http://app");
    const owner = headers["x-client-id"];
    const id = pathname.split("/api/ideas/")[1];
    const mine = [...rows.values()].filter((r) => r.owner === owner);
    if (method === "POST") {
      const r = JSON.parse(body);
      if (rows.has(r.id)) return Response.json({ message: "중복" }, { status: 409 });
      rows.set(r.id, { ...r, owner });
      return Response.json({ idea: r }, { status: 201 });
    }
    if (method === "GET") {
      const start = Number(searchParams.get("cursor") || 0);
      const page = mine.slice(start, start + pageSize).map(({ owner: _, ...r }) => ({ ...r, updatedAt: "서버 시각" }));
      return Response.json({ ideas: page, nextCursor: mine.length > start + pageSize ? String(start + pageSize) : null });
    }
    if (rows.get(id)?.owner !== owner) return Response.json({ message: "아이디어를 찾을 수 없어요." }, { status: 404 });
    if (method === "DELETE") {
      rows.delete(id);
      return new Response(null, { status: 204 });
    }
    const { saved, ...fields } = JSON.parse(body);
    const old = rows.get(id);
    rows.set(id, { ...old, ...fields, savedAt: saved ? old.savedAt || "나중" : null });
    return Response.json({ idea: rows.get(id) });
  };
  return { rows, fetcher };
}
const record = (n, savedAt = null) => ({ id: `id-${n}`, title: `제목 ${n}`, body: "본문", savedAt });

test("백업하면 새 기록은 만들고 이미 있는 기록은 고친 내용으로 맞춘다", async () => {
  const { rows, fetcher } = server();
  const api = { base: "/team8/", code: "a", fetcher };
  await backupAll(api, [record(1, "처음"), record(2)]);
  await backupAll(api, [{ ...record(1), title: "고친 제목" }, record(2, "저장"), record(3)]);
  assert.equal(rows.size, 3);
  assert.equal(rows.get("id-1").title, "고친 제목");
  assert.equal(rows.get("id-1").savedAt, null);
  assert.ok(rows.get("id-2").savedAt);
});
test("여러 쪽의 백업을 모두 가져오고 다른 코드의 백업은 섞지 않는다", async () => {
  const { rows, fetcher } = server();
  const mine = { base: "/", code: "a", fetcher }, other = { base: "/", code: "b", fetcher };
  await backupAll(mine, [1, 2, 3, 4, 5].map((n) => record(n)));
  await backupAll(other, [record(9)]);
  const found = await fetchBackup(mine);
  assert.deepEqual(found.map((r) => r.id), ["id-1", "id-2", "id-3", "id-4", "id-5"]);
  assert.ok(found.every((r) => !("updatedAt" in r)));
  assert.equal(await deleteBackup(mine), 5);
  assert.deepEqual([...rows.keys()], ["id-9"]);
});
test("서버 오류와 연결 실패를 성공으로 알리지 않는다", async () => {
  const broken = async () => Response.json({ message: "처리하지 못했어요." }, { status: 500 });
  await assert.rejects(backupAll({ base: "/", code: "a", fetcher: broken }, [record(1)]), /처리하지 못했어요/);
  const offline = async () => { throw new TypeError("fetch failed"); };
  await assert.rejects(fetchBackup({ base: "/", code: "a", fetcher: offline }), /연결하지 못했어요/);
  assert.ok(isBackupCode(crypto.randomUUID()) && !isBackupCode("1234"));
});
