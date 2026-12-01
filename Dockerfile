# Build the Vite app, then serve the static files with Nginx.
# Client routes (/vote, /dashboard/..., etc.) fall back to index.html.

FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Backend API address, baked into the build. Optional:
#  - Dokploy "Build-time Arguments" or "Environment": VITE_API_URL=https://api.bfoundation.rw/api/v1
#  - not set: the site calls the "api." subdomain of its own domain (see src/api/client.js).
# An empty build argument is removed so it can't hide a value from the .env file.
ARG VITE_API_URL=
RUN if [ -z "$VITE_API_URL" ]; then unset VITE_API_URL; fi; npm run build

FROM nginx:alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
