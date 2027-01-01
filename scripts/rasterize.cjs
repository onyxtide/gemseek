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
  await browser.close()
})()
