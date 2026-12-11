// Umami analytics (compose.analytics.yaml), only when the build has a website ID (VITE_UMAMI_ID).
// Cookieless: Umami counts unique visitors from a salted hash that rotates, and stores no personal data.
// On top of the page view it records, once per visit, each section a visitor reaches, each project they open and
// every link or button they click, with where on the page it was.
const id = import.meta.env.VITE_UMAMI_ID
// only the live site counts, not localhost or a preview
const domains = 'grobolsek.com,www.grobolsek.com'

const queue = []
function track(name, data) {
  name = name.slice(0, 50) // Umami's limit for event names
  if (window.umami) window.umami.track(name, data)
  else queue.push([name, data])
}

// what a link or button says, without the screen-reader extras ("(opens in a new tab)")
function label(el) {
  if (el.dataset.track) return el.dataset.track
  let text = ''
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('[class~="tw:sr-only"]')) text += walk.currentNode.data
  return text.replace(/\s+/g, ' ').trim() || el.getAttribute('aria-label') || el.getAttribute('href') || el.tagName.toLowerCase()
}

// the part of the page something is in: a section's id, else nav or footer
function place(el) {
  const part = el.closest('section[id], footer, nav, header')
  return part ? part.id || part.tagName.toLowerCase() : 'page'
}

export function startAnalytics() {
  if (!id || !domains.split(',').includes(location.hostname)) return

  const script = document.createElement('script')
  script.defer = true
  script.src = '/stats/s.js'
  script.dataset.websiteId = id
  script.dataset.hostUrl = `${location.origin}/stats`
  script.dataset.domains = domains
  script.dataset.excludeHash = 'true' // #projects and the rest are one page, not new page views
  script.onload = () => queue.splice(0).forEach(([name, data]) => window.umami?.track(name, data))
  document.head.append(script)

  // a section counts as seen once it crosses the middle of the screen
  const seen = new Set()
  const sections = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || seen.has(e.target.id)) continue
        seen.add(e.target.id)
        sections.unobserve(e.target)
        track(`View ${e.target.id}`)
      }
    },
    { rootMargin: '-50% 0px -50% 0px' },
  )
  document.querySelectorAll('main section[id], footer[id]').forEach((s) => sections.observe(s))

  // clicks on links and buttons; the rows that open (<details>) are counted by the toggle below
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target.closest('a, button')
      if (!el) return
      track(`Click ${label(el)}`, { href: el.getAttribute('href') || '', place: place(el) })
    },
    true,
  )

  // a project (or any other row) opened; toggle doesn't bubble, so listen while it travels down
  document.addEventListener(
    'toggle',
    (e) => {
      const d = e.target
      if (!(d instanceof HTMLDetailsElement) || !d.open) return
      const name = d.querySelector('.proj__name')?.textContent || label(d.querySelector('summary') || d)
      track(`Open ${name.trim()}`, { place: place(d) })
    },
    true,
  )
}
