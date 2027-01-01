/**
 * Browser half of the gemseek brand plugin: the name, the mark, the accent
 * colour, the page title and the favicon.
 *
 * The harness loads this file as a classic script, so it has no imports. The
 * line that defines MARK is written by `scripts/build-brand.js`.
 */
window.__ModuleLoader__.load({ id: 'gemseek-brand', factory: (require) => {
  const { jsx, jsxs } = require('react/jsx-runtime')

  const UPSTREAM_TITLE = 'DeepSeek Harness'
  const MARK = {"strokeWidth":7.2,"core":"M32.00 19.00L33.23 19.10L34.42 19.40L35.55 19.89L36.58 20.56L37.49 21.39L38.25 22.36L38.88 23.42L39.50 24.48L40.11 25.55L40.73 26.62L41.34 27.68L41.96 28.75L42.58 29.82L43.19 30.88L43.81 31.95L44.42 33.02L45.04 34.08L45.64 35.16L46.10 36.30L46.36 37.50L46.42 38.73L46.29 39.95L45.95 41.14L45.42 42.25L44.72 43.26L43.87 44.14L42.88 44.88L41.78 45.44L40.61 45.81L39.39 45.99L38.16 46.00L36.93 46.00L35.70 46.00L34.46 46.00L33.23 46.00L32.00 46.00L30.77 46.00L29.54 46.00L28.30 46.00L27.07 46.00L25.84 46.00L24.61 45.99L23.39 45.81L22.22 45.44L21.12 44.88L20.13 44.14L19.28 43.26L18.58 42.25L18.05 41.14L17.71 39.95L17.58 38.73L17.64 37.50L17.90 36.30L18.36 35.16L18.96 34.08L19.58 33.02L20.19 31.95L20.81 30.88L21.42 29.82L22.04 28.75L22.66 27.68L23.27 26.62L23.89 25.55L24.50 24.48L25.12 23.42L25.75 22.36L26.51 21.39L27.42 20.56L28.45 19.89L29.58 19.40L30.77 19.10L32.00 19.00Z","segments":["M28.37 7.02L28.96 6.86L29.56 6.73L30.17 6.63L30.78 6.56L31.39 6.51L32.00 6.50L32.61 6.51L33.22 6.56L33.83 6.63L34.44 6.73L35.04 6.86L35.63 7.02","M43.48 13.38L43.79 13.91L44.09 14.45L44.40 14.98L44.71 15.51L45.01 16.04L45.32 16.57L45.63 17.10L45.93 17.63L46.24 18.16L46.55 18.69L46.85 19.23L47.16 19.76","M52.35 28.74L52.65 29.27L52.96 29.81L53.27 30.34L53.57 30.87L53.88 31.40L54.19 31.93L54.49 32.46L54.80 32.99L55.11 33.52L55.41 34.05L55.72 34.59L56.03 35.12","M57.62 45.10L57.46 45.69L57.27 46.27L57.05 46.85L56.81 47.41L56.54 47.96L56.25 48.50L55.93 49.02L55.59 49.53L55.22 50.02L54.83 50.50L54.42 50.95L53.98 51.39","M44.55 55.00L43.93 55.00L43.32 55.00L42.71 55.00L42.09 55.00L41.48 55.00L40.87 55.00L40.25 55.00L39.64 55.00L39.03 55.00L38.41 55.00L37.80 55.00L37.19 55.00","M26.81 55.00L26.20 55.00L25.59 55.00L24.97 55.00L24.36 55.00L23.75 55.00L23.13 55.00L22.52 55.00L21.91 55.00L21.29 55.00L20.68 55.00L20.07 55.00L19.45 55.00","M10.02 51.39L9.58 50.95L9.17 50.50L8.78 50.02L8.41 49.53L8.07 49.02L7.75 48.50L7.46 47.96L7.19 47.41L6.95 46.85L6.73 46.27L6.54 45.69L6.38 45.10","M7.97 35.12L8.28 34.59L8.59 34.05L8.89 33.52L9.20 32.99L9.51 32.46L9.81 31.93L10.12 31.40L10.43 30.87L10.73 30.34L11.04 29.81L11.35 29.27L11.65 28.74","M16.84 19.76L17.15 19.23L17.45 18.69L17.76 18.16L18.07 17.63L18.37 17.10L18.68 16.57L18.99 16.04L19.29 15.51L19.60 14.98L19.91 14.45L20.21 13.91L20.52 13.38"],"colors":{"rind":"#1E7F63","core":"#DB3F76","rindOnDark":"#45C29B","coreOnDark":"#F26A98","ground":"#0D2B24"}}

  const markChildren = (rind, core) => [
    jsx('path', {
      d: MARK.segments.join(''), fill: 'none', stroke: rind, strokeWidth: MARK.strokeWidth,
      strokeLinecap: 'round', strokeLinejoin: 'round',
    }, 'rind'),
    jsx('path', { d: MARK.core, fill: core }, 'core'),
  ]

  const Mark = ({ size }) => jsxs('svg', {
    'width': size, 'height': size, 'viewBox': '0 0 64 64', 'aria-hidden': true,
    'children': markChildren('var(--gemseek-rind)', 'var(--gemseek-core)'),
  })

  const Name = () => jsx('span', { className: 'gemseek-name', children: 'gemseek' })

  const Headline = () => jsx('span', { children: 'Give the swarm a job' })

  const { rind, core, rindOnDark, coreOnDark } = MARK.colors
  const CSS = `
    :root {
      --gemseek-rind: ${rind};
      --gemseek-core: ${core};
    }
    html body, html body[data-ds-dark-theme] {
      --dsw-static-deepseek-50: rgb(236, 246, 242);
      --dsw-static-deepseek-100: rgb(222, 240, 233);
      --dsw-static-deepseek-200: rgb(197, 229, 217);
      --dsw-static-deepseek-300: rgb(150, 207, 187);
      --dsw-static-deepseek-400: rgb(69, 174, 140);
      --dsw-static-deepseek-450: rgb(46, 148, 116);
      --dsw-static-deepseek-500: ${rind};
      --dsw-static-deepseek-600: rgb(24, 103, 80);
      --dsw-static-deepseek-800: rgb(33, 66, 56);
      --dsw-static-deepseek-900: rgb(26, 50, 43);
      --dsw-alias-brand-primary-new-colorprimary-new-color: ${rind};
    }
    html body[data-ds-dark-theme] {
      --gemseek-rind: ${rindOnDark};
      --gemseek-core: ${coreOnDark};
    }
    .gemseek-name {
      font-size: 19px;
      font-weight: 650;
      letter-spacing: -0.02em;
      line-height: 1;
    }`

  const favicon = (segment, center) => `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="${MARK.segments.join('')}" fill="none" stroke="${segment}" stroke-width="${MARK.strokeWidth}" stroke-linecap="round"/><path d="${MARK.core}" fill="${center}"/></svg>`,
  )}`

  /** Replace the upstream product name wherever the harness writes the page title. */
  function ownTitle() {
    const title = document.querySelector('title')
    const rename = () => {
      if (document.title.includes(UPSTREAM_TITLE)) document.title = document.title.replace(UPSTREAM_TITLE, 'gemseek')
    }
    const observer = new MutationObserver(rename)
    observer.observe(title, { childList: true, characterData: true, subtree: true })
    rename()
    return () => observer.disconnect()
  }

  function ownHead() {
    const style = document.createElement('style')
    style.textContent = CSS
    document.head.append(style)
    for (const link of document.querySelectorAll('link[rel="icon"]')) {
      link.href = link.media.includes('dark') ? favicon(rindOnDark, coreOnDark) : favicon(rind, core)
    }
    // The upstream manifest would install the page under the upstream name and icon.
    for (const link of document.querySelectorAll('link[rel="manifest"], link[rel="apple-touch-icon"]')) link.remove()
    return () => style.remove()
  }

  return {
    inject: ['slots'],
    apply(ctx) {
      ctx.effect(ownHead, 'gemseek: style and icons')
      ctx.effect(ownTitle, 'gemseek: page title')
      const fill = (slot, component) => ctx.slots.inject(slot.name, () => ctx.slots.register(slot, component))
      fill({ name: 'sidebar.brand.mark' }, Mark)
      fill({ name: 'sidebar.brand.name' }, Name)
      fill({ name: 'conversation.hero.brand.mark' }, Mark)
      fill({ name: 'conversation.hero.headline', id: 'gemseek-headline' }, Headline)
    },
  }
} })
