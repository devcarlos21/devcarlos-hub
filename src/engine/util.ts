// Small browser helpers shared by engine modules.

export function $(selector: string, root: ParentNode = document): HTMLElement {
  const el = root.querySelector<HTMLElement>(selector)
  if (!el) throw new Error(`[torre] missing element: ${selector}`)
  return el
}

export function $$(selector: string, root: ParentNode = document): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(selector))
}

/** Storage access can throw (Safari private mode, blocked cookies, sandboxed iframes). */
type Store = 'local' | 'session'
function store(kind: Store): Storage | null {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage
  } catch {
    return null
  }
}
export function readStore(kind: Store, key: string): string | null {
  try {
    return store(kind)?.getItem(key) ?? null
  } catch {
    return null
  }
}
export function writeStore(kind: Store, key: string, value: string | null): void {
  try {
    const s = store(kind)
    if (!s) return
    if (value === null) s.removeItem(key)
    else s.setItem(key, value)
  } catch {
    /* quota / disabled: preference simply isn't remembered */
  }
}
