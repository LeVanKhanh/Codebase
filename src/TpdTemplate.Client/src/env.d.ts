interface ImportMetaEnv {
  /** Origin of the API, without a trailing slash. Empty: the API is on the same origin as the client. */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
