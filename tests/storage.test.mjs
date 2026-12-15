import test from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { addMissing, deleteRecord, listHistory, putRecord, updateRecord } from "../src/lib/storage.ts";
const input = { categoryId: "project", topic: "대학생 자투리 시간", constraints: "2명, 4주" };
const makeRecord = (title = "틈새 캠퍼스") => ({ ...input, id: crypto.randomUUID(), title, body: "아이디어 본문", modelId: "test", createdAt: new Date().toISOString(), savedAt: null });

test("저장하지 않은 성공 결과도 기록으로 조회하고 중복 저장하지 않는다", async () => {
  const record = makeRecord();
  await putRecord(record);
  let all = await listHistory();
  assert.ok(all.some((r) => r.id === record.id && r.savedAt === null));
  const saved = await putRecord(record, true),
    savedAgain = await putRecord(record, true);
  assert.equal(saved.savedAt, savedAgain.savedAt);
  all = await listHistory();
  assert.equal(all.filter((r) => r.id === record.id).length, 1);
  // A different browser tab writing the earlier unsaved object cannot clear savedAt.
  const rewritten = await putRecord(record);
  assert.equal(rewritten.savedAt, saved.savedAt);
});
test("8건 기록과 6건 저장을 다시 열어 조회한다", async () => {
  const batch = [];
  for (let i = 0; i < 8; i++) {
    const r = makeRecord(`아이디어 ${i}`);
    await putRecord(r, i < 6);
    batch.push(r.id);
  }
  const reopened = (await listHistory()).filter((r) => batch.includes(r.id));
  assert.equal(reopened.length, 8);
  assert.equal(reopened.filter((r) => r.savedAt).length, 6);
  assert.ok(
    reopened.every((r) => r.body && r.constraints === input.constraints),
  );
});
test("저장소 사용 불가 시 결과 원본은 유지된다", async () => {
  const record = makeRecord();
  const original = structuredClone(record);
  const factory = globalThis.indexedDB;
  globalThis.indexedDB = {
    open() {
      throw Error("storage unavailable");
    },
  };
  try {
    await assert.rejects(putRecord(record, true));
    assert.deepEqual(record, original);
  } finally {
    globalThis.indexedDB = factory;
  }
});
test("제목과 본문을 고치고 저장을 취소해도 생성 기록은 남는다", async () => {
  const record = makeRecord();
  await putRecord(record, true);
  const edited = await updateRecord(record.id, { title: " 새 제목 ", body: "새 본문" });
  assert.equal(edited.title, "새 제목");
  assert.ok(edited.savedAt && edited.updatedAt);
  assert.equal(edited.topic, record.topic);
  // 고치기 전 화면을 띄워 둔 다른 탭이 저장해도 수정 내용은 유지된다.
  assert.equal((await putRecord(record)).body, "새 본문");
  await assert.rejects(updateRecord(record.id, { title: "  " }), /제목과 본문/);
  await updateRecord(record.id, { saved: false });
  const kept = (await listHistory()).find((r) => r.id === record.id);
  assert.equal(kept.savedAt, null);
  assert.equal(kept.title, "새 제목");
});
test("삭제한 아이디어만 사라지고, 없는 아이디어는 고칠 수 없다", async () => {
  const gone = makeRecord(), stays = makeRecord();
  await putRecord(gone, true);
  await putRecord(stays);
  await deleteRecord(gone.id);
  const ids = (await listHistory()).map((r) => r.id);
  assert.ok(!ids.includes(gone.id) && ids.includes(stays.id));
  await assert.rejects(updateRecord(gone.id, { title: "복구" }), /찾을 수 없어요/);
});
test("가져오기는 기기에 없는 기록만 추가한다", async () => {
  const local = makeRecord("기기 제목"), remote = makeRecord();
  await putRecord(local);
  assert.equal(await addMissing([{ ...local, title: "서버 제목" }, remote]), 1);
  const all = await listHistory();
  assert.equal(all.find((r) => r.id === local.id).title, "기기 제목");
  assert.ok(all.some((r) => r.id === remote.id));
});
