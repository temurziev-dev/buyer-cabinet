import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const url = new URL(process.argv[2])
if (url.protocol !== 'https:' && url.hostname !== '127.0.0.1') {
  throw new Error('Public demo must use HTTPS')
}
const invoiceHash = '2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd'
const browser = await chromium.launch(
  process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }
)
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url())
  })
  const response = await page.goto(url.href)
  if (!response.ok()) throw new Error('HTTP ' + response.status())
  if (process.env.INDEX_HASH) {
    const hash = createHash('sha256').update(await response.body()).digest('hex')
    if (hash !== process.env.INDEX_HASH) throw new Error('Published index.html differs from build')
  }
  await page.getByText(/853933/).filter({ visible: true }).first().waitFor({ state: 'visible' })
  const invoice = page.locator('a[download][href$=".pdf"]:visible').first()
  const [download] = await Promise.all([page.waitForEvent('download'), invoice.click()])
  const content = await readFile(await download.path())
  if (createHash('sha256').update(content).digest('hex') !== invoiceHash) {
    throw new Error('Downloaded file differs from the original invoice')
  }
  if (errors.length) throw new Error(errors.join('\n'))
  console.log('OK', page.url(), '853933', download.suggestedFilename(), content.length)
} finally {
  await browser.close()
}
