FROM node:20-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

# nginx проксирует /api/ на backend. Адрес сервера определяет браузер.
ARG VITE_DIO_COMPANY_ID
ENV VITE_API_URL="" VITE_NOTIFICATIONS_STREAM_URL=""
ENV VITE_DIO_COMPANY_ID=$VITE_DIO_COMPANY_ID
COPY . .
RUN npm run build

FROM nginx:alpine

# Копируем собранные файлы
COPY --from=builder /app/dist /usr/share/nginx/html

# Копируем конфиг nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]