FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# 키는 이미지 레이어나 빌드 인자에 남기지 않고 BuildKit secret으로만 전달한다.
RUN --mount=type=secret,id=firebase_api_key \
    VITE_FIREBASE_API_KEY="$(cat /run/secrets/firebase_api_key 2>/dev/null || true)" npm run build

FROM nginx:stable-alpine
ENV API_BACKEND_URL=http://backend:8080
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
