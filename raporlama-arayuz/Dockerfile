# Stage 1: Build
FROM node:20-alpine AS build
WORKDIR /app

ARG VITE_INGESTION_URL=http://localhost:8080
ARG VITE_WORKER_URL=http://localhost:8081

ENV VITE_INGESTION_URL=$VITE_INGESTION_URL
ENV VITE_WORKER_URL=$VITE_WORKER_URL

COPY package.json package-lock.json* ./
RUN npm install
COPY . .
RUN npm run build

# Stage 2: Serve
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
