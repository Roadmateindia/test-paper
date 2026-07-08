const { chromium } = require('@playwright/test');

const BASE = 'http://localhost:5175';
const VP = { width: 390, height: 844 }; // iPhone 14 viewport

(async () => {
  const browser = await chromium.launch({ headless: false, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: VP });
  const page = await ctx.newPage();
  const ss = (n) => page.screenshot({ path: `/tmp/sc-${n}.png` });

  // Login
  await page.goto(BASE);
  await ss('01-login');
  await page.fill('input', '9828544444');
  await page.click('button');
  await page.waitForTimeout(2000);
  await ss('02-otp-screen');

  // OTP input
  const inputs = await page.$$('input');
  if (inputs.length === 1) {
    await inputs[0].fill('123456');
  } else {
    for (let i = 0; i < Math.min(inputs.length, 6); i++) await inputs[i].fill(String(i+1));
  }
  await ss('03-otp-entered');
  // Click "Verify & Login" button specifically (not the "← Back" button)
  await page.getByRole('button', { name: 'Verify & Login' }).click();
  await page.waitForTimeout(4000);
  await ss('04-post-login');
  console.log('Post-login URL:', page.url());

  // Check dashboard renders
  if (page.url().includes('setup')) {
    console.log('On setup page — profile not complete');
    await ss('05-setup');
  } else if (page.url().includes('dashboard')) {
    console.log('On dashboard');
    await ss('05-dashboard');
    // Check language toggle
    const langBtn = await page.$('button[title*="Hindi" i], button[title*="English" i]');
    console.log('Language toggle (desktop hidden, mobile only shown):', !!langBtn);
    // Hamburger menu (mobile viewport)
    const ham = await page.$('button');
    const buttons = await page.$$('button');
    const btTexts = await Promise.all(buttons.map(b => b.textContent()));
    console.log('Nav buttons:', btTexts.slice(0, 5));
  }

  // Navigate to groups
  await page.goto(`${BASE}/groups`);
  await page.waitForTimeout(1500);
  await ss('06-groups-page');

  // Navigate directly to group detail (group ID 5 created for test)
  const GROUP_ID = 5;
  await page.goto(`${BASE}/groups/${GROUP_ID}`);
  await page.waitForTimeout(2000);
  await ss('07-group-detail');
  console.log('Group detail URL:', page.url());
  const groupCards = [true]; // always try group detail

  if (groupCards.length > 0) {

    const allBtns = await page.$$('button');
    const btnLabels = await Promise.all(allBtns.map(b => b.textContent()));
    const tabButtons = btnLabels.filter(t => ['Members','Study Feed','Leaderboard','Chat','Notes'].includes(t.trim()));
    console.log('Tabs visible:', tabButtons);

    // Click Chat
    const chatBtn = allBtns.find(async (b) => {
      const t = await b.textContent();
      return t.trim() === 'Chat';
    });
    // Find by text
    const chatTab = await page.getByRole('button', { name: 'Chat', exact: true }).first();
    if (await chatTab.count()) {
      await chatTab.click();
      await page.waitForTimeout(600);
      await ss('08-chat-tab');
      console.log('✓ Chat tab clicked');
      const msgInput = await page.$('input[placeholder]');
      if (msgInput) {
        const ph = await msgInput.getAttribute('placeholder');
        console.log('  Chat input placeholder:', ph);
      }
    } else {
      console.log('✗ Chat tab not found');
      await ss('08-no-chat');
    }

    // Notes tab
    const notesTab = await page.getByRole('button', { name: 'Notes', exact: true }).first();
    if (await notesTab.count()) {
      await notesTab.click();
      await page.waitForTimeout(600);
      await ss('09-notes-tab');
      console.log('✓ Notes tab clicked');
      // Check Add Note button
      const addNote = await page.$('button:text("+"), button');
      const notesBtns = await page.$$('button');
      const nbtLabels = await Promise.all(notesBtns.map(b => b.textContent()));
      console.log('  Buttons in Notes tab:', nbtLabels.filter(t => t.includes('Note')));
    } else {
      console.log('✗ Notes tab not found');
    }

    // Members tab — DM
    const membersTab = await page.getByRole('button', { name: 'Members', exact: true }).first();
    if (await membersTab.count()) {
      await membersTab.click();
      await page.waitForTimeout(400);
      await ss('10-members-tab');
      const dmBtns = await page.$$('button');
      const dmLabels = await Promise.all(dmBtns.map(b => b.textContent()));
      const hasDM = dmLabels.some(t => t.includes('DM'));
      console.log('✓ DM buttons found:', hasDM);
    }
  } else {
    console.log('No groups — testing hamburger menu + lang toggle only');
  }

  // Papers page — time limit
  await page.goto(`${BASE}/papers`);
  await page.waitForTimeout(1500);
  await ss('11-papers');
  const createPaperTab = await page.getByRole('button', { name: /Create Paper/i }).first();
  if (await createPaperTab.count()) {
    await createPaperTab.click();
    await page.waitForTimeout(600);
    await ss('12-create-paper');
    const selects = await page.$$('select');
    const selectLabels = [];
    for (const s of selects) {
      const opts = await s.$$eval('option', ops => ops.map(o => o.textContent));
      selectLabels.push(opts.slice(0, 3));
    }
    console.log('Select options in Create Paper:', selectLabels);
    const hasTimeLimit = selectLabels.some(opts => opts.some(o => o.includes('min') || o.includes('No limit')));
    console.log('✓ Time limit select found:', hasTimeLimit);
  }

  // Hamburger menu
  await page.goto(`${BASE}/dashboard`);
  await page.waitForTimeout(1000);
  const hambBtn = await page.$$('button');
  const hambLabels = await Promise.all(hambBtn.map(b => b.textContent()));
  const hamIdx = hambLabels.findIndex(t => t.includes('☰'));
  if (hamIdx >= 0) {
    await hambBtn[hamIdx].click();
    await page.waitForTimeout(400);
    await ss('13-hamburger-open');
    console.log('✓ Hamburger menu opened');
    // Check lang toggle in menu
    const menuBtns = await page.$$('button');
    const menuLabels = await Promise.all(menuBtns.map(b => b.textContent()));
    const hasLangToggle = menuLabels.some(t => t.includes('हिंदी') || t.includes('English'));
    console.log('✓ Language toggle in mobile menu:', hasLangToggle);
  }

  await browser.close();
  console.log('\nDone. Screenshots at /tmp/sc-*.png');
})().catch(e => { console.error('FAIL:', e.message); process.exit(1); });
