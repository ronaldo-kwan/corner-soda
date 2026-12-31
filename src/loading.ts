/** Remembers, until the tab is closed, that this visitor has seen the loading screen. index.html reads it too. */
export const SEEN = 'corner-soda-welcomed'
/** Measured from when the page was opened, so slow connections never wait extra. */
export const MINIMUM = 1300
/** The text and buttons work without the 3D can, so nobody waits longer than this for it. */
export const LIMIT = 4000
const FILL = 300, LIFT = 800

export type Loading = { ready(): void, opened: Promise<void> }

/** Runs the loading screen in index.html, which shows before any of this code has arrived. */
export function createLoading(cover: HTMLElement | null, root: HTMLElement | null): Loading {
  if (!cover) return { ready() {}, opened: Promise.resolve() }
  let lifted!: () => void, finishing = false
  const opened = new Promise<void>((done) => { lifted = done })
  // Keeps the keyboard out of the page while it is covered.
  if (root) root.inert = true
  function finish() {
    if (finishing) return
    finishing = true
    clearTimeout(limit)
    setTimeout(() => {
      cover!.classList.add('full')
      setTimeout(() => {
        cover!.classList.add('open')
        if (root) root.inert = false
        try { sessionStorage.setItem(SEEN, '1') } catch { /* It only shows again next time. */ }
        lifted()
        setTimeout(() => cover!.remove(), LIFT)
      }, FILL)
    }, Math.max(0, MINIMUM - FILL - performance.now()))
  }
  const limit = setTimeout(finish, LIMIT)
  return { ready: () => { void Promise.resolve(document.fonts?.ready).then(finish, finish) }, opened }
}

const find = (id: string) => typeof document === 'undefined' ? null : document.getElementById(id)
export const loading = createLoading(find('loading'), find('root'))
