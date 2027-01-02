// Temporary: opens the installed app twice and prints what its window shows.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { _electron } from 'playwright-core'
const base = process.env.GEMSEEK_BASE ?? join(process.env.LOCALAPPDATA ?? '', 'Programs')
const exe = process.env.GEMSEEK_APP ?? join(base, readdirSync(base).find(name => name.startsWith('gemseek')), 'gemseek.exe')
for (let run = 1; run <= 2; run++) {
  const start = Date.now()
  const seconds = () => ((Date.now() - start) / 1000).toFixed(1).padStart(6)
  const app = await _electron.launch({ executablePath: exe, args: process.platform === 'linux' ? ['--no-sandbox'] : [], timeout: 180_000 })
  const page = await app.firstWindow({ timeout: 180_000 })
  page.on('console', m => console.log(seconds(), 'console', m.type(), m.text().slice(0, 300)))
  page.on('requestfailed', r => console.log(seconds(), 'failed', r.url().slice(0, 150), r.failure()?.errorText))
  let last
  while (Date.now() - start < 100_000) {
    const text = await page.evaluate(() => location.origin + ' | ' + document.body?.innerText.replace(/\s+/g, ' ')).catch(e => 'error ' + e.message.slice(0, 80))
    if (text !== last) console.log(seconds(), (last = text).slice(0, 1500))
    await new Promise(r => setTimeout(r, 500))
    if (Date.now() - start > 30_000 && !/Starting gemseek/.test(text) && text === last && /127\.0\.0\.1/.test(text)) break
  }
  await app.close()
  console.log(seconds(), 'closed')
}
