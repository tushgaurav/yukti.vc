// Shared by every page: input modality, mobile menu, header state and the
// contact dialog. Page scripts live in src/pages/.
const root = document.documentElement
document.addEventListener('keydown', () => { root.dataset.input = 'keyboard' }, true)
document.addEventListener('pointerdown', () => { root.dataset.input = 'pointer' }, true)

const header = document.querySelector('.topbar')
const menu = header.querySelector('.menu')
const nav = header.querySelector('nav')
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

// Moving text needs a way to stop it. Hidden under reduced motion by CSS.
for (const marquee of document.querySelectorAll('.marquee')) {
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.className = 'marquee-toggle'
  toggle.setAttribute('aria-label', 'Pause scrolling names')
  toggle.setAttribute('aria-pressed', 'false')
  toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pause" d="M8 5v14M16 5v14"/><path class="play" d="M7 4.5v15l13-7.5z"/></svg>'
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-pressed', String(marquee.classList.toggle('paused')))
  })
  marquee.append(toggle)
}

const markScrolled = () => header.classList.toggle('scrolled', scrollY > 0)
markScrolled()
addEventListener('scroll', markScrolled, { passive: true })

// Every link to the studio inbox opens the dialog, so visitors without a
// mail app can still copy the address. data-contact picks the prompt.
const prompts = {
  founder: ['Build with us', 'Tell us what you’re building, what works and what broke last week. If you have a video of the prototype, send a link.'],
  partner: ['Partner with us', 'Tell us what you make or which line you run, and the kind of partnership you have in mind. A datasheet or a photo of the shop floor helps.'],
  careers: ['Join the studio', 'Send a short note about what you’d like to work on and a photo of something you’ve built.'],
  visit: ['Visit the workshop', 'Tell us when you’d like to come by and what you’re working on. The lab is open Monday to Saturday.'],
  general: ['Get in touch', 'Write to the studio with a question, a partnership idea or a problem on your factory floor.'],
}
const dialog = document.querySelector('dialog')
const copy = dialog.querySelector('.copy')
const status = copy.querySelector('[role="status"]')
const address = dialog.querySelector('.mail > span')
let reset
for (const trigger of document.querySelectorAll('a[href^="mailto:capital@yukti.vc"]')) {
  if (dialog.contains(trigger)) continue
  trigger.setAttribute('aria-haspopup', 'dialog')
  trigger.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const [heading, text] = prompts[trigger.dataset.contact] ?? prompts.general
    dialog.querySelector('h2').textContent = heading
    dialog.querySelector('p').textContent = text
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
