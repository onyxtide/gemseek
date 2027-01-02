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
  const MARK = {"full":{"crown":"M14.13 9.97A1.7 1.7 0 0 1 15.48 9.3L48.52 9.3A1.7 1.7 0 0 1 49.87 9.97L58.28 20.97A1.7 1.7 0 0 1 56.93 23.7L7.07 23.7A1.7 1.7 0 0 1 5.72 20.97Z","workers":["M4.67 27.51A0.8 0.8 0 0 1 5.28 26.2L17.38 26.2A0.8 0.8 0 0 1 18 27.51L11.95 34.73A0.8 0.8 0 0 1 10.72 34.73Z","M21.05 27.6A0.8 0.8 0 0 1 22.28 27.6L28.33 34.82A0.8 0.8 0 0 1 27.72 36.13L15.62 36.13A0.8 0.8 0 0 1 15 34.82Z","M25.34 27.51A0.8 0.8 0 0 1 25.95 26.2L38.05 26.2A0.8 0.8 0 0 1 38.66 27.51L32.61 34.73A0.8 0.8 0 0 1 31.39 34.73Z","M41.72 27.6A0.8 0.8 0 0 1 42.95 27.6L49 34.82A0.8 0.8 0 0 1 48.38 36.13L36.28 36.13A0.8 0.8 0 0 1 35.67 34.82Z","M46 27.51A0.8 0.8 0 0 1 46.62 26.2L58.72 26.2A0.8 0.8 0 0 1 59.33 27.51L53.28 34.73A0.8 0.8 0 0 1 52.05 34.73Z","M15 39.85A0.8 0.8 0 0 1 15.62 38.53L27.72 38.53A0.8 0.8 0 0 1 28.33 39.85L22.28 47.07A0.8 0.8 0 0 1 21.05 47.07Z","M31.39 39.93A0.8 0.8 0 0 1 32.61 39.93L38.66 47.15A0.8 0.8 0 0 1 38.05 48.47L25.95 48.47A0.8 0.8 0 0 1 25.34 47.15Z","M35.67 39.85A0.8 0.8 0 0 1 36.28 38.53L48.38 38.53A0.8 0.8 0 0 1 49 39.85L42.95 47.07A0.8 0.8 0 0 1 41.72 47.07Z","M25.34 52.18A0.8 0.8 0 0 1 25.95 50.87L38.05 50.87A0.8 0.8 0 0 1 38.66 52.18L32.61 59.4A0.8 0.8 0 0 1 31.39 59.4Z"]},"small":{"crown":"M14.23 10.17A1.7 1.7 0 0 1 15.58 9.5L48.42 9.5A1.7 1.7 0 0 1 49.77 10.17L57.87 20.77A1.7 1.7 0 0 1 56.52 23.5L7.48 23.5A1.7 1.7 0 0 1 6.13 20.77Z","workers":["M5.86 28.47A1.2 1.2 0 0 1 6.78 26.5L26.22 26.5A1.2 1.2 0 0 1 27.14 28.47L17.42 40.07A1.2 1.2 0 0 1 15.58 40.07Z","M31.08 28.43A1.2 1.2 0 0 1 32.92 28.43L42.64 40.03A1.2 1.2 0 0 1 41.72 42L22.28 42A1.2 1.2 0 0 1 21.36 40.03Z","M36.86 28.47A1.2 1.2 0 0 1 37.78 26.5L57.22 26.5A1.2 1.2 0 0 1 58.14 28.47L48.42 40.07A1.2 1.2 0 0 1 46.58 40.07Z","M21.36 46.97A1.2 1.2 0 0 1 22.28 45L41.72 45A1.2 1.2 0 0 1 42.64 46.97L32.92 58.57A1.2 1.2 0 0 1 31.08 58.57Z"]},"colors":{"rind":"#1E7F63","core":"#DB3F76","rindOnDark":"#45C29B","coreOnDark":"#F26A98","ground":"#0D2B24"}}

  /** Nine small facets run together in a small mark, so it gets the drawing with four. */
  const Mark = ({ size }) => {
    const { workers, crown } = size < 28 ? MARK.small : MARK.full
    return jsxs('svg', {
      'width': size, 'height': size, 'viewBox': '0 0 64 64', 'aria-hidden': true,
      'children': [
        jsx('path', { d: workers.join(''), fill: 'var(--gemseek-rind)' }, 'workers'),
        jsx('path', { d: crown, fill: 'var(--gemseek-core)' }, 'crown'),
      ],
    })
  }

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

  const favicon = (rindColor, coreColor) => `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="${MARK.small.workers.join('')}" fill="${rindColor}"/><path d="${MARK.small.crown}" fill="${coreColor}"/></svg>`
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
