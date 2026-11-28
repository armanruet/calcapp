export type IdDeps = {
  now?: () => number
  random?: () => number
}

// DES-003 / DEC-009: crypto.randomUUID() needs a secure context, so it is
// undefined over plain HTTP and on older Safari. Fall back to a timestamp plus
// eight random base-36 characters, with the clock and randomness injectable so
// the fallback is deterministic in tests.
export function newExpenseId(deps: IdDeps = {}): string {
  const cryptoApi = globalThis.crypto
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID()
  }

  const now = deps.now ?? (() => Date.now())
  const random = deps.random ?? (() => Math.random())

  let suffix = ''
  for (let i = 0; i < 8; i += 1) {
    suffix += Math.floor(random() * 36).toString(36)
  }

  return `${now().toString(36)}-${suffix}`
}
