# Shoomla frontend: Vite build, then nginx serves the static files on port 80 (docs/process/DEPLOY.md).
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts: `prepare` installs the git hooks, which have no use in an image.
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
# Vite bakes these into the JS: a change needs a new build, not a restart. The defaults give the demo (MSW mock).
ARG VITE_API_BASE_URL=http://localhost:3000
ARG VITE_API_MOCKING=true
RUN npm run build

FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
