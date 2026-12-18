const root = document.documentElement
document.addEventListener('keydown', () => { root.dataset.input = 'keyboard' }, true)
document.addEventListener('pointerdown', () => { root.dataset.input = 'pointer' }, true)

const menu = document.querySelector('.menu')
const nav = document.querySelector('nav')
const compact = matchMedia('(max-width: 800px)')

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('visible', open)
}
menu.hidden = false
menu.addEventListener('click', event => {
  const opening = !nav.classList.contains('visible')
  setMenu(opening)
  if (opening && event.detail === 0) nav.querySelector('a').focus()
})
compact.addEventListener('change', () => setMenu(false))
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false)
})
document.addEventListener('focusin', event => {
  if (!event.target.closest('nav, .menu')) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('visible')) {
    setMenu(false)
    menu.focus()
  }
})

const links = Array.from(nav.querySelectorAll('a'))
const sections = links.map(link => document.querySelector(link.hash))
function markSection() {
  nav.parentElement.classList.toggle("scrolled", scrollY > 0)
  const anchor = Math.max(innerHeight * .32, nav.parentElement.offsetHeight + 1)
  const active = sections.findIndex(section => {
    const { top, bottom } = section.getBoundingClientRect()
    return top <= anchor && bottom > anchor
  })
  links.forEach((link, index) => {
    if (link.hasAttribute('aria-current') === (index === active)) return
    if (index === active) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
markSection()
window.addEventListener('scroll', markSection, { passive: true })
window.addEventListener('resize', markSection)

const dialog = document.querySelector('dialog')
const copy = dialog.querySelector('.copy')
const status = copy.querySelector('[role="status"]')
const address = dialog.querySelector('.mail > span')
let reset
for (const trigger of document.querySelectorAll('[data-contact]')) {
  trigger.setAttribute('aria-haspopup', 'dialog')
  trigger.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const founder = trigger.dataset.contact === 'founder'
    dialog.querySelector('h2').textContent = founder ? 'Build with us' : 'Get in touch'
    dialog.querySelector('p').textContent = founder
      ? 'Tell us what you’re building, what works and what broke last week. If you have a video of the prototype, send a link.'
      : 'Have a question, a partnership in mind or a problem on your factory floor? Write to the studio.'
    dialog.querySelector('a').href = trigger.href
    dialog.showModal()
  })
}
dialog.querySelector('.close').addEventListener('click', () => dialog.close())
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return
  const rect = dialog.getBoundingClientRect()
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
})
dialog.addEventListener('close', () => {
  clearTimeout(reset)
  status.textContent = 'Copy'
})
copy.addEventListener('click', async () => {
  clearTimeout(reset)
  try {
    await navigator.clipboard.writeText(address.textContent)
    status.textContent = 'Copied'
  } catch {
    window.getSelection().selectAllChildren(address)
    status.textContent = 'Selected'
  }
  reset = setTimeout(() => { status.textContent = 'Copy' }, 2000)
})
