/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_HOME_ASSISTANT_ORIGIN?: string;
  readonly VITE_PUBLIC_BASE_URL?: string;
  readonly VITE_OAUTH_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
