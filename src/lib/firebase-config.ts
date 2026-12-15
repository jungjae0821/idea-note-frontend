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

// 팀 Firebase 프로젝트의 웹 앱 설정. 웹 페이지에 공개되는 식별값이며 비밀키가 아니다.
// 로그인은 Firebase 콘솔에서 승인한 도메인에서만 된다.
export const TEAM_FIREBASE_CONFIG = JSON.stringify({
  apiKey: "AIzaSyCe6Po8sySfUXf_GjNxNFl-gIR0fndsC0M",
  authDomain: "idea-note-team8.firebaseapp.com",
  projectId: "idea-note-team8",
  appId: "1:507234354068:web:ac7b670e5a758776cb4581",
});
