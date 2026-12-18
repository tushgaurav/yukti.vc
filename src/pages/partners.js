// Partners page: category filter for the perk directory. Without JS every
// perk shows and the filter bar stays hidden.
const header = document.querySelector('.topbar')
const bar = document.querySelector('.perk-filter')
const list = document.querySelector('.perk-list')
const rows = [...list.children]
const chips = [...bar.querySelectorAll('[data-filter]')]
const status = bar.querySelector('[role="status"]')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

const matches = (row, key) => key === 'all' || row.dataset.category === key
const report = shown => `Showing ${shown} of ${rows.length} perks`

for (const chip of chips) {
  const count = rows.filter(row => matches(row, chip.dataset.filter)).length
  chip.querySelector('.n').innerHTML = `${count}<span class="visually-hidden"> perks</span>`
}
status.textContent = report(rows.length)
bar.hidden = false

function select(chip) {
  if (chip.getAttribute('aria-pressed') === 'true') return
  for (const other of chips) other.setAttribute('aria-pressed', String(other === chip))

  const key = chip.dataset.filter
  const shown = rows.filter(row => {
    row.hidden = !matches(row, key)
    return !row.hidden
  })
  status.textContent = report(shown.length)

  // A reader deep in the list would be left below a shorter one: bring its
  // first row back up under the sticky header and filter bar.
  const gap = list.getBoundingClientRect().top - header.offsetHeight - bar.offsetHeight
  if (gap < 0) scrollBy({ top: gap, behavior: 'instant' })

  if (reduced.matches || document.documentElement.dataset.input === 'keyboard') return
  for (const row of shown) {
    row.animate(
      [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
      { duration: 200, easing: 'cubic-bezier(.23,1,.32,1)' },
    )
  }
}

for (const chip of chips) chip.addEventListener('click', () => select(chip))
