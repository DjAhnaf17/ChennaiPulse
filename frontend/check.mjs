import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server = process.argv[2] ? null : await preview({preview:{host:'127.0.0.1'}})
const browser = await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error(e.message))
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,110))})
  await page.goto(process.argv[2]||server.resolvedUrls.local[0])
  await page.getByText(/Synthetic pilot · Supabase/).waitFor({timeout:16000})
  const total=page.locator('b').first()
  const start=Number(await total.textContent())
  await page.getByText('Cab',{exact:true}).click()
  const cab=Number(await total.textContent())
  assert(cab>0 && cab<start)
  await page.getByText(/Dry/).click()
  assert(Number(await total.textContent())>cab)
  await page.getByText('17:15',{exact:true}).click()
  await page.locator('.row').last().click()
  await page.locator('.maplibregl-popup-content').waitFor({timeout:12000})
  await page.waitForTimeout(2000)
  console.log('Map loaded, forecasts:',start,cab,'tile warning:',await page.locator('.surface small').count())
  assert.equal(await page.locator('.surface small').count(),0)
  await page.setViewportSize({width:390,height:844})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  console.log('Mobile width passed')
} finally {
  await browser.close()
  await server?.close()
}
