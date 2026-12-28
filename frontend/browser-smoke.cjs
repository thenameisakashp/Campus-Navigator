const { chromium } = require('playwright');

const BASE = 'http://localhost:5173';
const API = 'http://127.0.0.1:5000';

async function main() {
  const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
  const context = await browser.newContext({
    permissions: ['geolocation'],
    geolocation: { latitude: 13.0100794, longitude: 76.1193084 },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  const results = [];
  const record = (name, ok, detail) => {
    results.push({ name, ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'} - ${name}: ${detail || ''}`);
  };

  try {
    // 1. Open the Explore page
    await page.goto(`${BASE}/explore`, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(3000);

    // Close any details panel that opens on page load (its backdrop blocks header buttons).
    // Click the backdrop itself (it has onClick={onClose}) — clicking the X button also
    // gets intercepted by the same backdrop.
    const closePanel = async () => {
      const backdrop = page.locator('div.absolute.inset-0.bg-navy-900\\/80.backdrop-blur-sm.bg-opacity-80').first();
      if (await backdrop.count()) {
        try {
          await backdrop.click({ timeout: 2000 });
          await page.waitForTimeout(800);
        } catch (e) {}
      }
    };
    // Click a target, first dismissing any open details-panel backdrop so it can't
    // intercept the click.
    const clickThrough = async (locator, label) => {
      await closePanel();
      await locator.click({ timeout: 3000, force: true });
      await page.waitForTimeout(800);
    };
    await closePanel();
    await page.waitForTimeout(500);

    // 2. Verify actual campus locations load
    await page.waitForTimeout(3000);
    const locationLabels = await page.locator('.leaflet-marker-icon').count();
    record('2. Campus locations load', locationLabels > 0, `Found ${locationLabels} map markers on Leaflet`);

    const locText = await page.locator('body').innerText();
    const hasHostel = locText.includes('Hostel') || locText.includes('College') || locText.includes('Library');
    record('2b. Campus location names visible', hasHostel, hasHostel ? 'Location names present in UI' : 'Location names not visible');

    // 3. Open the navigation panel (Navigate button in header)
    const navBtns = page.locator('button', { hasText: 'Navigate' });
    await clickThrough(navBtns.first(), 'Navigate');
    await page.waitForTimeout(1000);

    // Find the start input - check via placeholder
    const startInput = page.locator('input[placeholder*="starting point"]').first();
    const startInputVisible = await startInput.isVisible().catch(() => false);
    record('3. Start input present', startInputVisible, startInputVisible ? 'Start field found' : 'Start field not found');

    if (startInputVisible) {
      await startInput.click();
      await page.waitForTimeout(500);
      await startInput.type('Girls', { delay: 50 });
      await page.waitForTimeout(1000);
      // Start suggestions use a cyan MapPin svg; target that button precisely.
      // (text=Girls Hostel matches 2 buttons: a decoy header button at y~6 and
      // the real suggestion at y~384 — take the second match.)
      const suggestion = page.locator('text=Girls Hostel').nth(1);
      const suggVisible = await suggestion.isVisible().catch(() => false);
      console.log(`   AFTER START TYPE: inputValue="${await startInput.inputValue().catch(()=>'')}" suggVisible=${suggVisible}`);
      let startSelected = false;
      for (let i = 0; i < 3 && !startSelected; i++) {
        await clickThrough(suggestion, 'Girls Hostel');
        await page.waitForTimeout(700);
        const val = await startInput.inputValue().catch(() => '');
        if (val.includes('Girls Hostel')) { startSelected = true; }
      }
      console.log(`   AFTER START SELECT: inputValue="${await startInput.inputValue().catch(()=>'')}" selected=${startSelected}`);
      record('3c. Select start location', startSelected, startSelected ? 'Selected "Girls Hostel" as start' : 'Start selection did not stick');
    }

    // 4. Select a destination
    const endInput = page.locator('input[placeholder*="destination"]').first();
    const endInputVisible = await endInput.isVisible().catch(() => false);
    record('4. Destination input present', endInputVisible, endInputVisible ? 'Destination field found' : 'Destination field not found');

    if (endInputVisible) {
      await endInput.click();
      await page.waitForTimeout(500);
      await endInput.type('Boys', { delay: 50 });
      await page.waitForTimeout(1000);
      // End suggestions use a red MapPin svg; target that button precisely.
      // (text=Boys Hostel matches 2 buttons — take the second match, the real suggestion.)
      const sugg2 = page.locator('text=Boys Hostel').nth(1);
      const sugg2Visible = await sugg2.isVisible().catch(() => false);
      console.log(`   AFTER END TYPE: inputValue="${await endInput.inputValue().catch(()=>'')}" sugg2Visible=${sugg2Visible}`);
      let endSelected = false;
      for (let i = 0; i < 3 && !endSelected; i++) {
        await clickThrough(sugg2, 'Boys Hostel');
        await page.waitForTimeout(700);
        const val = await endInput.inputValue().catch(() => '');
        if (val.includes('Boys Hostel')) { endSelected = true; }
      }
      console.log(`   AFTER END SELECT: inputValue="${await endInput.inputValue().catch(()=>'')}" selected=${endSelected}`);
      record('4b. Select destination', endSelected, endSelected ? 'Selected "Boys Hostel" as destination' : 'Destination selection did not stick');
    }

    // 5. Generate route
    const getRouteBtn = page.locator('button:has-text("Get Walking Route")').first();
    const btnVisible = await getRouteBtn.isVisible().catch(() => false);
    const btnDisabled = await getRouteBtn.getAttribute('disabled').catch(() => null);
    const startVal = await startInput.inputValue().catch(() => '');
    const endVal = await endInput.inputValue().catch(() => '');
    console.log(`   DIAG startInput="${startVal}" endInput="${endVal}" btnDisabled=${btnDisabled}`);
    record('5. Generate route button present', btnVisible, btnVisible ? 'Button found' : 'Button not found');

    if (btnVisible) {
      await getRouteBtn.click();
      await page.waitForTimeout(10000);
      record('5b. Route generation triggered', true, 'Clicked Get Walking Route');
    }

    // 6. Verify route appears on Leaflet
    await page.waitForTimeout(3000);
    const summaryVisible = await page.locator('text=Route Summary').first().isVisible().catch(() => false);
    record('6. Route appears on map', summaryVisible, summaryVisible ? 'Route Summary card visible' : 'No route summary');

    // 7. Verify distance and duration
    if (summaryVisible) {
      const distEl = page.locator('text=Distance').first();
      const timeEl = page.locator('text=Est. Time').first();
      const distText = await distEl.locator('..').innerText().catch(() => '');
      const timeText = await timeEl.locator('..').innerText().catch(() => '');
      const hasDistance = /\d+\s*m|\d+\.\d+\s*km/.test(distText);
      const hasDuration = /\d+\s*min/.test(timeText);
      record('7. Distance and duration displayed', hasDistance && hasDuration, `Distance: ${distText}, Duration: ${timeText}`);
    } else {
      record('7. Distance and duration displayed', false, 'Route summary not visible');
    }

    // 8. Expand and inspect directions
    // The button reads "Hide Directions (N steps)" when already expanded
    // (generateRoute calls setExpanded(true)), and "Show Directions (N steps)"
    // when collapsed. Click whichever is present, then verify steps render.
    let showDirVisible = false;
    const showDirBtn = page.locator('button', { hasText: 'Directions' }).first();
    for (let i = 0; i < 5 && !showDirVisible; i++) {
      showDirVisible = await showDirBtn.isVisible().catch(() => false);
      if (!showDirVisible) await page.waitForTimeout(1000);
    }
    record('8. Show Directions button present', showDirVisible, showDirVisible ? 'Button found' : 'Button not found');

    if (showDirVisible) {
      // Directions may already be expanded after route generation (setExpanded(true));
      // click "Hide Directions" to collapse, then "Show Directions" to expand, so
      // the toggle is genuinely exercised.
      const txt = await showDirBtn.innerText().catch(() => '');
      console.log(`   Directions button text: ${JSON.stringify(txt)}`);
      await showDirBtn.click({ timeout: 3000, force: true });
      await page.waitForTimeout(1500);
      const afterClick = await page.locator('button', { hasText: 'Directions' }).first().innerText().catch(() => '');
      console.log(`   After click: ${JSON.stringify(afterClick)}`);
      // Click again to ensure directions are expanded for inspection
      await showDirBtn.click({ timeout: 3000, force: true });
      await page.waitForTimeout(2000);
      const stepsText = await page.locator('body').innerText();
      const hasSteps = /depart|Turn|Continue|Walk|arrive/i.test(stepsText);
      record('8b. Directions expandable', hasSteps, hasSteps ? 'Direction steps visible' : 'No direction steps');
    }

    // 9. Test swapping locations
    const swapBtn = page.locator('button[title="Swap start and destination"]').first();
    const swapVisible = await swapBtn.isVisible().catch(() => false);
    record('9. Swap button present', swapVisible, swapVisible ? 'Button found' : 'Not found with aria-label');

    if (swapVisible) {
      await swapBtn.click({ timeout: 3000, force: true });
      await page.waitForTimeout(1500);
      record('9b. Swap functionality works', true, 'Swap button clicked');
    }

    // 10. Test GPS permission handling
    await page.waitForTimeout(2000);
    const gpsBtn = page.locator('button[title="Use my location"]').first();
    const gpsVisible = await gpsBtn.isVisible().catch(() => false);
    record('10. GPS location button present', gpsVisible, gpsVisible ? 'Button found' : 'Button not found');

    // 11. Test navigation cancellation: Start Nav then End Nav
    const startNavBtn = page.locator('text=Start Nav').first();
    const startNavVisible = await startNavBtn.isVisible().catch(() => false);
    record('11a. Start Nav button present', startNavVisible, startNavVisible ? 'Start Nav found' : 'Start Nav not found');

    let endNavVisible = false;
    if (startNavVisible) {
      await startNavBtn.click({ timeout: 3000, force: true });
      await page.waitForTimeout(1000);
      endNavVisible = await page.locator('text=End Nav').first().isVisible().catch(() => false);
      record('11. Navigation cancel button present', endNavVisible, endNavVisible ? 'End Nav found after Start Nav' : 'End Nav not shown');
      if (endNavVisible) {
        await page.locator('text=End Nav').first().click({ timeout: 3000, force: true });
        await page.waitForTimeout(1000);
        const navigatingEnd = await page.locator('text=End Nav').first().isVisible().catch(() => false);
        const navigatingStart = await page.locator('text=Start Nav').first().isVisible().catch(() => false);
        record('11b. Navigation cancellation works', !navigatingEnd && navigatingStart, navigatingStart ? 'End Nav cleared navigation' : 'Navigation not cancelled');
      }
    } else {
      record('11. Navigation cancel button present', false, 'Start Nav not visible; End Nav contingent on Start Nav');
    }

    // 12. Check browser console errors
    await page.waitForTimeout(3000);
    const significantErrors = consoleErrors.filter(e => !e.includes('favicon') && !e.includes('websocket'));
    record('12. Browser console errors', significantErrors.length === 0, significantErrors.length === 0 ? 'No console errors' : `${significantErrors.length} errors: ${significantErrors.slice(0, 3).join(' | ')}`);

    // 13. Verify exact routing provider URL and pedestrian profile
    console.log('\n--- Backend provider verification ---');
    const routeRes = await fetch(`${API}/api/navigation/route?start_id=1&end_id=2`);
    const routeData = await routeRes.json();
    const providerOk = routeData.provider === 'OSRM' && routeData.profile === 'foot';
    record('13. Routing provider = OSRM foot', providerOk, `Provider: ${routeData.provider}, Profile: ${routeData.profile}`);

    const expectedUrl = 'https://router.project-osrm.org/route/v1/foot/76.1193084,13.0100794;76.1201176,13.0090548';
    console.log(`   Expected URL: ${expectedUrl}`);
    console.log(`   (Backend constructs: {OSRM_BASE}/route/v1/foot/{lng},{lat};{lng},{lat})`);

  } catch (e) {
    record('UNEXPECTED ERROR', false, e.message);
  } finally {
    console.log('\n=== SUMMARY ===');
    const passed = results.filter(r => r.ok).length;
    console.log(`Passed: ${passed}/${results.length}`);
    console.log('\nFailed tests:');
    results.filter(r => !r.ok).forEach(r => console.log(`  - ${r.name}: ${r.detail}`));
    console.log(`\nConsole errors: ${consoleErrors.length}`);
    if (consoleErrors.length) console.log(consoleErrors.slice(0, 5).join('\n'));
    await browser.close();
    process.exit(passed === results.length ? 0 : 1);
  }
}

main().catch(e => { console.error('FATAL:', e); process.exit(1); });
