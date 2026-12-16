# 아이디어 노트 프론트

기존 아이디어 노트에서 분리한 독립 React/Vite 프론트 저장소입니다. 부모 저장소나 Cloudflare·Vinext 런타임을 import하지 않습니다.

## 실행

Node.js 22.13 이상이 필요합니다. 백엔드 API를 먼저 5174 포트에서 실행한 뒤 이 폴더에서 실행하세요.

```powershell
npm.cmd ci
npm.cmd run dev
```

http://127.0.0.1:5173에서 접속합니다. .env.example을 .env.local로 복사해 API_BACKEND_URL을 바꾸면 다른 API 서버에 연결할 수 있습니다. 이 값에 Gemini 키나 비밀값을 넣지 마세요.

구글 로그인에 쓰는 Firebase 웹 API 키는 저장소에 두지 않습니다. 로컬에서는 Git에서 제외되는 .env.local에 `VITE_FIREBASE_API_KEY=`로 넣고, 배포에서는 백엔드 저장소의 GitHub Secret `FIREBASE_API_KEY`를 이미지 빌드 때 전달합니다. 값이 없으면 로그인만 안 되고 나머지 기능은 동작합니다.

개발·preview 서버는 /api와 /common을 지정한 API 서버로 프록시합니다. 사용자 Gemini 키는 페이지 메모리에만 보관하고 /api/generate를 통해 백엔드로 전달합니다. 프론트에서 Google 생성 API를 직접 호출하지 않습니다.

## 빌드·검증

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

산출물은 dist/, preview 주소는 http://127.0.0.1:4173입니다. 기기 기록·테마·Firebase 선택 로그인·카카오 문의·오프라인 조회를 유지했습니다. 아이디어 제목·본문 수정, 저장 취소, 삭제는 기기(IndexedDB)에서 처리합니다. 설정의 서버 백업은 사용자가 누를 때만 /api/ideas로 복사하며 자동 동기화는 하지 않습니다. 기존 5173 주소를 사용하면 동일 브라우저의 IndexedDB 기록이 유지됩니다. 주소·포트가 바뀌면 기기 저장 영역이 달라집니다.

## 독립 배포

정적 호스팅에서 dist를 제공하고 /api 및 /common을 백엔드로 리버스 프록시하세요. SPA 경로는 index.html로 연결합니다. vite의 개발 프록시는 정적 빌드에 포함되지 않습니다.

Docker/Nginx 실행 예시:

```powershell
docker build --secret id=firebase_api_key,env=VITE_FIREBASE_API_KEY -t idea-note-frontend .
docker run --rm -p 5173:80 -e API_BACKEND_URL=http://host.docker.internal:5174 idea-note-frontend
```

API_BACKEND_URL에는 경로가 없는 백엔드 origin을 지정합니다. 컨테이너에서 접근 가능한 실제 API 주소로 바꿔 주세요. 로컬 API 서버를 Docker에서 연결하려면 백엔드도 해당 인터페이스에 노출되어야 합니다. 운영에서는 API 서비스 주소를 사용하세요.

프론트 저장소의 GitHub Actions는 저장소 테스트와 배포 빌드를 실행합니다. 실행의 Summary에서 테스트 통과 및 실패 수를 확인할 수 있습니다. docs의 기존 제품 검증 기록은 분리 이전 기록입니다.
