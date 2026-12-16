import test from "node:test";
import assert from "node:assert/strict";
import { parseFirebaseConfig, teamFirebaseConfig } from "../src/lib/firebase-config.ts";

const expected = {
  apiKey: "test-key_123",
  authDomain: "demo.firebaseapp.com",
  projectId: "demo",
  appId: "1:23:web:45",
};

test("Firebase 설정은 JSON과 콘솔에서 복사한 코드를 모두 받는다", () => {
  assert.deepEqual(parseFirebaseConfig(JSON.stringify(expected)), expected);
  const snippet = `// https://firebase.google.com/docs/web/setup
const firebaseConfig = {
  apiKey: "test-key_123",
  authDomain: "demo.firebaseapp.com",
  projectId: "demo",
  appId: "1:23:web:45"
};
const app = initializeApp(firebaseConfig);`;
  assert.deepEqual(parseFirebaseConfig(snippet), expected);
});
test("Firebase 설정에 필수 값이 없거나 키가 가려졌으면 이유를 안내한다", () => {
  assert.throws(() => parseFirebaseConfig('{"apiKey":"a"}'), /projectId/);
  assert.throws(
    () =>
      parseFirebaseConfig(
        JSON.stringify({ ...expected, apiKey: "AIza••••" }),
      ),
    /다시 복사/,
  );
});
test("팀 Firebase 키는 빌드 때 받은 값을 쓰고, 없으면 로그인할 수 없다고 안내한다", () => {
  assert.equal(teamFirebaseConfig(" test-key_123 ").apiKey, "test-key_123");
  assert.throws(() => teamFirebaseConfig(undefined), /Firebase 키/);
  assert.throws(() => teamFirebaseConfig(""), /Firebase 키/);
});
