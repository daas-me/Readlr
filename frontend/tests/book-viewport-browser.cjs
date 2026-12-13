// Run against Vite with an installed Playwright module and the preview URL.
const { chromium } = require(process.argv[2] || 'playwright');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const base = process.argv[3] || 'http://127.0.0.1:4173';

async function checkFit(page, label, action) {
  await action.waitFor({ state: 'visible' });
  // A Playwright click would scroll the button into view, masking a layout regression.
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const problem = await action.evaluate(button => {
    const rect = button.getBoundingClientRect();
    for (let el = button.parentElement; el; el = el.parentElement) {
      if (getComputedStyle(el).overflowY === 'visible') continue;
      const bounds = el.getBoundingClientRect();
      if (rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1 ||
          el.scrollTop || el.scrollHeight > el.clientHeight + 2) {
        return el.className || el.tagName;
      }
    }
    return button.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)) ? null : 'covered';
  });
  assert.equal(problem, null, label + ': ' + problem);
  if (process.env.READLR_QA_DIR) await page.screenshot({path:join(process.env.READLR_QA_DIR,label+'.png')});
}

async function checkPageTurn(page, button) {
  // Measure the layout under the 3D transform, not the foreshortened projection.
  const sizes = () => [...document.querySelectorAll('.chronicle-page')].map(p => {
    const content = p.firstElementChild;
    const zoom = Number(getComputedStyle(p).zoom);
    return [content.offsetWidth * zoom, content.offsetHeight * zoom,
      (content.querySelector('.book-page-map')?.offsetHeight || 0) * zoom];
  });
  const [before] = await page.evaluate(sizes);
  await button.click();
  await page.locator('.album-turning-leaf').waitFor({state:'attached', timeout:3000});
  const during = await page.evaluate(sizes);
  await page.locator('.album-turning-leaf').waitFor({state:'detached', timeout:3000});
  const [after] = await page.evaluate(sizes);
  const expect = during.length === 3 ? [after, before, after] :
    (await button.getAttribute('aria-label')) === 'Next page' ?
      [before, after, before, after] : [after, before, before, after];
  assert.equal(during.length,expect.length);
  during.forEach((dims,i) => dims.forEach((value,j) =>
    assert.ok(Math.abs(value-expect[i][j])<=2, 'Page changed size during turn: '+dims+' vs '+expect[i])));
}

async function openBook(browser, reducedMotion) {
  const page = await browser.newPage({viewport:{width:1366,height:825}, reducedMotion});
  const button = name => page.getByRole('button', {name, exact:typeof name==='string'});
  await page.goto(base+'/review');
  await button('Open this book').click();
  await button('I know how').click();
  return {page,button};
}

async function run() {
  const browser = await chromium.launch({channel:process.env.READLR_BROWSER_CHANNEL});
  try {
    const animated = await openBook(browser, 'no-preference');
    for(const [width,height] of [[1536,960],[390,844],[844,390]]) {
      const {page,button}=animated;
      await page.setViewportSize({width,height});
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await checkPageTurn(page,button('Next page'));
      await checkPageTurn(page,button('Previous page'));
    }
    await animated.page.close();
    const {page,button}=await openBook(browser,'reduce');
    for (let i=0; i<2; i++) {
      await checkFit(page, 'page-'+i, button('Next page'));
      await button('Next page').click();
    }
    await button(/word adventure/i).click();
    for (const [word,letter] of [['mango','m'],['apple','a'],['top','t']]) {
      await button(word).click();
      await button('Place in '+letter+' basket').click();
    }
    await checkFit(page,'orchard',button('To the word train'));
    await button('To the word train').click();
    await button('Hear the mystery word').click();
    await button('am').click();
    const example = page.getByText('I am Milo. I am happy to read with you!', {exact:false});
    assert.equal(await example.count(),0);
    await button('Continue').click();
    await button('Hear the word').click();
    for (const [letter,slot] of [['a',1],['m',2]]) {
      await button('Letter '+letter).click();
      await button('Letter position '+slot).click();
    }
    for (const [width,height] of [[1366,825],[1024,768],[390,844],[844,390],[1280,720]]) {
      await page.setViewportSize({width,height});
      await checkFit(page,'train-'+width,button('Continue'));
      assert.equal(await example.count(),0);
      assert.equal(await page.locator('.gate-carriage.is-filled').count(),2);
    }
    await button('Continue').click();
    await button('Hear the word').click();
    await checkFit(page,'read-aloud',button('Say am'));
    assert.equal(await example.count(),0);
    assert.equal(await button('Skip').count(),0);
    await button('Help').click();
    await page.locator('.reading-narration').getByText(/I am Milo/).waitFor();
    assert.equal(await page.locator('.reading-play').getByText(/I am Milo/).count(),0);
    for (const [width,height] of [[1280,720],[390,844],[640,360],[320,545]]) {
      await page.setViewportSize({width,height});
      await checkFit(page,'skip-'+width,button('Skip'));
    }
    await button('Skip').click();
    await page.locator('.reading-play--repair').waitFor({timeout:5000});
    await checkFit(page,'after-skip',button('Hear the word'));
    assert.equal(await button('Skip').count(),0);
    assert.equal(await example.count(),0);
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode=1; });
