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

// 팀 Firebase 프로젝트의 웹 앱 설정. API 키는 저장소에 두지 않고 빌드할 때
// VITE_FIREBASE_API_KEY로 받는다(배포는 GitHub Secret, 로컬은 .env.local).
// 빌드된 파일에는 값이 들어가므로 비밀키를 이 방식으로 넣으면 안 된다.
export function teamFirebaseConfig(apiKey: string | undefined): FirebaseConfig {
  if (!apiKey?.trim())
    throw new Error(
      "이 버전에는 팀 Firebase 키가 들어 있지 않아 로그인할 수 없어요.",
    );
  return {
    apiKey: apiKey.trim(),
    authDomain: "idea-note-team8.firebaseapp.com",
    projectId: "idea-note-team8",
    appId: "1:507234354068:web:ac7b670e5a758776cb4581",
  };
}
