// Run against Vite. All learner requests are intercepted in a fresh browser context.
const { chromium } = require(process.argv[2] || 'playwright');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const base = process.argv[3] || 'http://127.0.0.1:4173';

async function run() {
  const browser = await chromium.launch({channel:process.env.READLR_BROWSER_CHANNEL});
  try {
    const page = await browser.newPage({ reducedMotion:'reduce', viewport:{width:1366,height:768} });
    page.setDefaultTimeout(12000);
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem('auth_token','fixture');
      new MutationObserver(() => {
        if (document.body?.textContent.includes('Let us reconnect')) window.hadReconnect = true;
      }).observe(document,{subtree:true,childList:true});
    });
    const frames = Array.from({length:18},(_,i) => ({
      id:i+1, asset_key:i%2?'indigo-classic':'sunrise-ring', name:'Reading frame '+(i+1), unlocked:i<7, equipped:i===0
    }));
    const responses = {
      '/auth/profile':{user:{id:7,name:'Reader',role:'learner',email:'learner@example.invalid'}},
      '/learner/me':{learner:{id:12,name:'Reader',grade:1}},
      '/frames/me':{frames,avatars:[]},
      '/settings/me':{settings:{sound_volume:80,dark_mode:false,voice_feedback:true}},
      '/study/me':{active:false},
      '/admin/classroom/me':{policy:{mode:'open',stage:null,message:'',surveyUrl:''}},
      '/evidence/me/reading-progress':{completed:[],available:['gate'],epoch:0},
      '/evidence/me/curriculum-state':{schemaVersion:1,campOrientationStep:3,guidedStops:[],guidedActivities:{},guidedRounds:{},carouselFocus:0,stickerBookOpened:false,soundRecordings:[],updatedAt:new Date().toISOString()},
    };
    const statuses = {'/auth/profile':[503],'/learner/me':[503]};
    await page.route('**/api/**',route => {
      const path = new URL(route.request().url()).pathname.slice(4);
      const status = statuses[path]?.shift() || 200;
      return route.fulfill({status,json:status===200 ? responses[path] ?? {} : {}});
    });
    const button = name => page.getByRole('button',{name});
    await page.goto(base+'/home');
    await button('Continue online').click();
    await button(/Grown-ups/).click();
    assert.equal(await page.evaluate(() => !!window.hadReconnect), false);
    assert.deepEqual(statuses,{'/auth/profile':[], '/learner/me':[]});
    await page.getByRole('menuitem',{name:'Settings'}).click();
    const trigger = button(/Change avatar/);
    await trigger.click();
    const picker = page.locator('.settings-avatar-picker');
    await picker.waitFor();
    await picker.locator('.settings-frame-choices button').last().waitFor({state:'attached'});
    assert.equal(await picker.locator('button[aria-label^="Choose"][aria-pressed="true"]').count(),1);
    assert.equal(await picker.locator('.settings-frame-choices button').count(),frames.length);
    for (const [width,height] of [[1366,768],[942,700],[768,1024],[390,844],[640,360],[320,545]]) {
      await page.setViewportSize({width,height});
      const result = await picker.evaluate(dialog => {
        const body = dialog.querySelector('.settings-avatar-choices');
        const last = body.querySelector('button:last-of-type:last-child[title]');
        const close = dialog.querySelector('header button');
        const rect = dialog.getBoundingClientRect();
        const visible = el => {
          const box = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(box.x + box.width/2,box.y+box.height/2));
        };
        body.scrollTop = body.scrollHeight;
        const reachable = visible(close) && visible(last);
        body.scrollTop = 0;
        return reachable && visible(close) && visible(body.querySelector('button')) &&
          rect.top >= 0 && rect.bottom <= innerHeight && body.scrollWidth <= body.clientWidth+1;
      });
      assert.ok(result,'Avatar picker clipped at '+width+'x'+height);
      if (process.env.READLR_QA_DIR) await page.screenshot({path:join(process.env.READLR_QA_DIR,'avatar-'+width+'.png')});
    }
    await page.keyboard.press('Escape');
    await picker.waitFor({state:'hidden'});
    await trigger.click();
    await picker.getByRole('button',{name:/Choose .* avatar/}).nth(1).click();
    await button('No').click();
    await picker.waitFor({state:'hidden'});

    statuses['/auth/profile']=[503,503];
    await page.reload();
    await page.getByRole('heading',{name:'Let us reconnect'}).waitFor();
    assert.equal(await page.evaluate(()=>localStorage.getItem('auth_token')), 'fixture');
    await button('Try again').click();
    await button(/Grown-ups/).waitFor();
    statuses['/auth/profile']=[401];
    await page.reload();
    await page.waitForFunction(()=>localStorage.getItem('auth_token')===null);
    assert.deepEqual(failures,[]);
    console.log('Passed profile retries, account expiry and avatar picker on six viewport sizes.');
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
