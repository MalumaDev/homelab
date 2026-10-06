// Palette proposals (palettes.css): chosen in the mockup bar; the tinted one takes a hue, as the
// administrator's accent colour would (FR-G-16).
Object.assign(S.en, {
  palette: 'Palette',
  palCurrent: 'A as agreed',
  palLayered: '1. Layered',
  palTinted: '2. Tinted from the accent',
  palColourful: '3. Colour in the content',
  hue: 'Accent hue',
})
Object.assign(S.it, {
  palette: 'Palette',
  palCurrent: 'A come concordata',
  palLayered: '1. A livelli',
  palTinted: '2. Tinta dall’accento',
  palColourful: '3. Colore nei contenuti',
  hue: 'Tinta dell’accento',
})

document.querySelector('.mockbar').insertAdjacentHTML(
  'beforeend',
  `
  <label><span data-t="palette"></span>
    <select id="mock-palette">
      <option value="" data-t="palCurrent"></option>
      <option value="layered" data-t="palLayered"></option>
      <option value="tinted" data-t="palTinted"></option>
      <option value="colourful" data-t="palColourful"></option>
    </select>
  </label>
  <label id="hue-wrap" hidden><span data-t="hue"></span><input type="range" id="mock-hue" min="0" max="359" value="265" /></label>`,
)

const setPalette = (v) => {
  const r = document.documentElement
  v ? (r.dataset.palette = v) : delete r.dataset.palette
  document.getElementById('mock-palette').value = v
  document.getElementById('hue-wrap').hidden = v !== 'tinted'
}
document.addEventListener('change', (e) => {
  if (e.target.id === 'mock-palette') setPalette(e.target.value)
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'mock-hue')
    document.documentElement.style.setProperty('--hue', e.target.value)
})

const before = window.afterRender
window.afterRender = () => {
  before?.()
  document
    .querySelectorAll('#mock-palette [data-t], [data-t="palette"], [data-t="hue"]')
    .forEach((o) => {
      o.textContent = t(o.dataset.t)
    })
}

// Hook for the accessibility check: each palette on the home, a document, its comments and a menu.
const base = { ...window.__mock.states }
const inPalette = (p, state, hue) => () => {
  setPalette(p)
  document.documentElement.style.setProperty('--hue', hue ?? 265)
  base[state]()
}

for (const k of Object.keys(base))
  window.__mock.states[k] = () => {
    setPalette('')
    base[k]()
  }
for (const p of ['layered', 'tinted', 'colourful']) {
  Object.assign(window.__mock.states, {
    [`${p} home`]: inPalette(p, 'home'),
    [`${p} doc`]: inPalette(p, 'doc editor'),
    [`${p} comments`]: inPalette(p, 'doc comments'),
    [`${p} history`]: inPalette(p, 'doc history'),
    [`${p} account`]: inPalette(p, 'account'),
  })
}
Object.assign(window.__mock.states, {
  'tinted hue 150 doc': inPalette('tinted', 'doc editor', 150),
  'tinted hue 30 home': inPalette('tinted', 'home', 30),
  'tinted hue 90 doc': inPalette('tinted', 'doc comments', 90),
  'tinted hue 200 doc': inPalette('tinted', 'doc comments', 200),
  'tinted hue 330 doc': inPalette('tinted', 'doc comments', 330),
})
render()
