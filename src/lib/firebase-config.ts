export type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  [field: string]: string;
};
const FIELD =
  /["']?\b(apiKey|authDomain|projectId|storageBucket|messagingSenderId|appId|measurementId)["']?\s*:\s*["']([^"']*)["']/g;

// Firebase 콘솔은 JSON이 아니라 키에 따옴표가 없는 자바스크립트 코드를 보여 준다.
// JSON과 콘솔에서 복사한 코드를 모두 받는다. 붙여넣은 코드는 실행하지 않는다.
export function parseFirebaseConfig(text: string): FirebaseConfig {
  const config: Record<string, string> = {};
  for (const [, field, value] of text.matchAll(FIELD))
    config[field] = value.trim();
  if (!config.apiKey || !config.authDomain || !config.projectId)
    throw new Error(
      "Firebase 설정의 apiKey, authDomain, projectId를 확인해주세요.",
    );
  if (!/^[\w-]+$/.test(config.apiKey))
    throw new Error(
      "apiKey가 가려졌거나 잘못 복사됐어요. Firebase 콘솔에서 다시 복사해주세요.",
    );
  return config as FirebaseConfig;
}
