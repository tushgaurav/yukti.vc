// About page: local time in Sector 63 for the Why Noida section. The
// markup ships the static UTC offset, so the section reads fine without JS.
const clock = document.querySelector('[data-clock]')

if (clock) {
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  let timer
  const tick = () => {
    clearTimeout(timer)
    const now = new Date()
    const time = format.format(now)
    clock.textContent = time
    clock.dateTime = time
    clock.dataset.live = ''
    // Wake just after the next minute boundary.
    timer = setTimeout(tick, 60_000 - (now.getTime() % 60_000) + 50)
  }
  tick()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') tick()
  })
}
