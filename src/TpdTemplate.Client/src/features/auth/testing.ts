/** An unsigned token for unit tests: the client never checks signatures. */
export function createToken({ name = 'Zoë', expiresInSeconds = 60 } = {}): string {
  const claims = JSON.stringify({ name, exp: Math.floor(Date.now() / 1000) + expiresInSeconds })
  const base64 = btoa(String.fromCharCode(...new TextEncoder().encode(claims)))
  return `e30.${base64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}.signature`
}
