// The three steps under the headline light up the part of the stone that does the work.
const stone = document.querySelector('.stone')
const buttons = [...document.querySelectorAll('.steps button')]
let playing

function show(step) {
  stone.dataset.step = step
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.step === step))
}

for (const button of buttons) {
  button.addEventListener('click', () => {
    clearTimeout(playing)
    show(button.dataset.step)
  })
}

// Play the job through once, then rest on the last step.
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  show('check')
} else {
  show('plan')
  playing = setTimeout(() => {
    show('build')
    playing = setTimeout(() => show('check'), 2400)
  }, 1600)
}
