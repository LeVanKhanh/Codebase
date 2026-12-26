interface ImportMetaEnv {
  /** Origin of the API, without a trailing slash. Empty: the API is on the same origin as the client. */
  readonly VITE_API_BASE_URL?: string
  /** OAuth client id of the web application, from the Google Cloud console. Public. Empty: no Google button. */
  readonly VITE_GOOGLE_CLIENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
