/** An unsigned token for unit tests: the client never checks signatures. `name: null` leaves the name out. */
export function createToken({ name = 'Zoë', email, expiresInSeconds = 60 }: { name?: string | null; email?: string; expiresInSeconds?: number } = {}): string {
  const claims = JSON.stringify({ name: name ?? undefined, email, exp: Math.floor(Date.now() / 1000) + expiresInSeconds })
  const base64 = btoa(String.fromCharCode(...new TextEncoder().encode(claims)))
  return `e30.${base64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}.signature`
}
