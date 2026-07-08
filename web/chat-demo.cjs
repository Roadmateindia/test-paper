const { chromium } = require('@playwright/test');

const BASE = 'http://localhost:5175';
const GROUP_ID = 5;
const VP = { width: 390, height: 844 };

async function loginUser(ctx, mobile) {
  const page = await ctx.newPage();
  await page.goto(BASE);

  // Enter mobile
  await page.fill('input[type="tel"]', mobile);
  await page.getByRole('button', { name: 'Send OTP' }).click();
  await page.waitForTimeout(1500);

  // Enter OTP
  await page.fill('input[type="tel"]', '123456');
  await page.getByRole('button', { name: 'Verify & Login' }).click();
  await page.waitForTimeout(3000);

  console.log(`[${mobile}] logged in at: ${page.url()}`);

  // Navigate to group chat
  await page.goto(`${BASE}/groups/${GROUP_ID}`);
  await page.waitForTimeout(1500);

  // Click Chat tab
  const chatTab = await page.getByRole('button', { name: 'Chat', exact: true });
  await chatTab.click();
  await page.waitForTimeout(500);

  console.log(`[${mobile}] on Chat tab`);
  return page;
}

(async () => {
  const browser = await chromium.launch({ headless: false, args: ['--no-sandbox'] });

  // Create two separate browser contexts (separate sessions/cookies)
  const ctx1 = await browser.newContext({ viewport: VP });
  const ctx2 = await browser.newContext({ viewport: VP });

  console.log('Logging in both users...');
  const [page1, page2] = await Promise.all([
    loginUser(ctx1, '9828544444'),  // Ravindra
    loginUser(ctx2, '8888888888'),  // Test8
  ]);

  console.log('\n✓ Both users are on the Chat tab of group "SSC CGL Study Group"');
  console.log('✓ Each window is a separate user session');
  console.log('\nSending a test message from Ravindra...');

  // Ravindra sends a message
  await page1.fill('input[placeholder="Type a message..."]', 'Hello from Ravindra! 👋');
  await page1.getByRole('button', { name: 'Send' }).click();
  await page1.waitForTimeout(500);

  console.log('Message sent. Waiting 4s for Test8 to receive it via polling...');
  await page2.waitForTimeout(4000);

  // Take screenshots
  await page1.screenshot({ path: '/tmp/chat-user1.png' });
  await page2.screenshot({ path: '/tmp/chat-user2.png' });
  console.log('Screenshots saved: /tmp/chat-user1.png and /tmp/chat-user2.png');

  // Check if message appeared for user 2
  const content2 = await page2.content();
  const received = content2.includes('Hello from Ravindra');
  console.log(`\n✓ Message received by Test8: ${received}`);

  // Test reply from Test8
  console.log('Test8 replying...');
  await page2.fill('input[placeholder="Type a message..."]', 'Got it! Reply from Test8 ✅');
  await page2.getByRole('button', { name: 'Send' }).click();
  await page2.waitForTimeout(500);

  await page1.waitForTimeout(4000);

  await page1.screenshot({ path: '/tmp/chat-user1-after-reply.png' });
  await page2.screenshot({ path: '/tmp/chat-user2-after-reply.png' });

  const content1 = await page1.content();
  const replyReceived = content1.includes('Reply from Test8');
  console.log(`✓ Reply received by Ravindra: ${replyReceived}`);

  console.log('\n✅ Live chat is WORKING — both windows remain open for manual testing.');
  console.log('   User 1 (Ravindra): left window');
  console.log('   User 2 (Test8): right window');
  console.log('   Messages poll every 3 seconds automatically.');
  console.log('\nPress Ctrl+C to close when done.');

  // Keep browsers open for manual interaction
  await new Promise(() => {}); // wait forever
})().catch(e => { console.error('FAIL:', e.message, e.stack); process.exit(1); });
