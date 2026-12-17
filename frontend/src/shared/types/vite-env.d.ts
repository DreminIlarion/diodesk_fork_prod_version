/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_NOTIFICATIONS_STREAM_URL?: string;
  readonly VITE_DIO_COMPANY_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}