/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_SERVER_BASE_URL?: string;
    readonly VITE_CLIENT_BASE_URL?: string;
    readonly VITE_GOOGLE_API_KEY?: string;
    readonly VITE_GOOGLE_API_URL?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
