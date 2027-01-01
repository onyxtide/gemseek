#!/usr/bin/env node
/**
 * Renders the PNG icons from the SVG files in `brand/`. Run it after
 * `npm run brand` when the mark changes, with Playwright and Chromium installed.
 */
const { mkdirSync, readFileSync } = require('node:fs')
const { dirname, join, resolve } = require('node:path')
const { chromium } = require('playwright')

const ROOT = resolve(__dirname, '..')
const ICONS = [
  ['brand/icon-desktop.svg', 1024, 'apps/desktop/build/icon.png', true],
  ['brand/icon.svg', 1024, 'apps/ios/Gemseek/Assets.xcassets/AppIcon.appiconset/icon.png', false],
  ['brand/icon.svg', 512, 'brand/icon-512.png', false],
  ['brand/icon.svg', 180, 'site/public/icon-180.png', false],
]

;(async () => {
  const browser = await chromium.launch()
  for (const [source, size, target, omitBackground] of ICONS) {
    const page = await browser.newPage({ viewport: { width: size, height: size } })
    await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${readFileSync(join(ROOT, source), 'utf8')}`)
    mkdirSync(dirname(join(ROOT, target)), { recursive: true })
    await page.screenshot({ path: join(ROOT, target), omitBackground })
    await page.close()
  }
  // The card that social networks show for a link to the home page.
  const font = readFileSync(join(ROOT, 'site/public/fonts/gabarito.woff2')).toString('base64')
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await card.setContent(`<style>
    @font-face { font-family: Gabarito; src: url(data:font/woff2;base64,${font}); font-weight: 400 900 }
    body { margin: 0; padding: 20px; height: 630px; box-sizing: border-box; background: #1E7F63; font-family: Gabarito; color: #0D2B24 }
    main { height: 100%; box-sizing: border-box; border: 12px solid #E4F3EA; border-radius: 80px; background: #FBDDE6; display: flex; align-items: center; justify-content: space-between; padding: 0 64px }
    h1 { margin: 0; font-size: 116px; line-height: .92; font-weight: 800; letter-spacing: -.025em; width: 600px }
    p { margin: 32px 0 0; font-size: 36px; line-height: 1.2; width: 560px } svg { width: 400px; height: 400px; flex: none }
  </style><main><div><h1>Give the swarm a job</h1><p>gemseek: Gemini plans, DeepSeek workers build</p></div>${readFileSync(join(ROOT, 'brand/mark.svg'), 'utf8')}</main>`)
  await card.evaluate(() => document.fonts.ready)
  await card.screenshot({ path: join(ROOT, 'site/public/card.png') })
  await browser.close()
})()
