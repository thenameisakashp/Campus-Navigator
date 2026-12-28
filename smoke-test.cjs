const http = require('http');

function request(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, headers: res.headers, data: JSON.parse(data) }); }
        catch (e) { resolve({ status: res.statusCode, headers: res.headers, raw: data }); }
      });
    }).on('error', reject);
  });
}
function requestFollowRedirects(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        requestFollowRedirects(res.headers.location).then(resolve, reject);
      } else {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try { resolve({ status: res.statusCode, headers: res.headers, data: JSON.parse(data) }); }
          catch (e) { resolve({ status: res.statusCode, headers: res.headers, raw: data }); }
        });
      }
    }).on('error', reject);
  });
}

const results = [];
const record = (name, ok, detail) => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} - ${name}: ${detail || ''}`); };

(async () => {
  // 1. Locations endpoint
  const locRes = await requestFollowRedirects('http://127.0.0.1:5000/api/locations');
  record('1. /api/locations returns 10 GECH locations',
    locRes.status === 200 && Array.isArray(locRes.data) && locRes.data.length === 10,
    `status=${locRes.status}, count=${Array.isArray(locRes.data) ? locRes.data.length : 'n/a'}`);

  const loc1 = Array.isArray(locRes.data) && locRes.data.find(l => l.name === 'Girls Hostel');
  const loc2 = Array.isArray(locRes.data) && locRes.data.find(l => l.name === 'Boys Hostel');
  record('1b. Seeded locations found', !!loc1 && !!loc2,
    `Girls Hostel=${!!loc1}, Boys Hostel=${!!loc2}`);

  // 2. Pedestrian routing by IDs
  const routeRes = await request(`http://127.0.0.1:5000/api/navigation/route?start_id=${loc1.id}&end_id=${loc2.id}`);
  const r = routeRes.data && routeRes.data.routes && routeRes.data.routes[0];
  record('2. Pedestrian route by IDs', routeRes.status === 200 && !!r && r.distance > 0,
    `status=${routeRes.status}, provider=${routeRes.data && routeRes.data.provider}, profile=${routeRes.data && routeRes.data.profile}, distance=${r && r.distance}m`);

  record('2b. Provider = OSRM, profile = foot',
    routeRes.data && routeRes.data.provider === 'OSRM' && routeRes.data.profile === 'foot',
    `provider=${routeRes.data && routeRes.data.provider}, profile=${routeRes.data && routeRes.data.profile}`);

  record('2c. Route has steps and geometry',
    !!r && r.steps && r.steps.length > 0 && r.geometry && r.geometry.coordinates && r.geometry.coordinates.length > 0,
    `steps=${r && r.steps ? r.steps.length : 0}, coords=${r && r.geometry && r.geometry.coordinates ? r.geometry.coordinates.length : 0}`);

  // 3. Routing by coordinates
  const routeCoordRes = await request(`http://127.0.0.1:5000/api/navigation/route?start_lat=${loc1.latitude}&start_lng=${loc1.longitude}&end_lat=${loc2.latitude}&end_lng=${loc2.longitude}`);
  const rc = routeCoordRes.data && routeCoordRes.data.routes && routeCoordRes.data.routes[0];
  record('3. Routing by lat/lng matches ID route',
    rc && r && Math.abs(rc.distance - r.distance) < 0.01,
    `distance=${rc && rc.distance}m vs ${r && r.distance}m`);

  // 4. Swap route
  const swapRes = await request(`http://127.0.0.1:5000/api/navigation/route?start_id=${loc2.id}&end_id=${loc1.id}`);
  const rs = swapRes.data && swapRes.data.routes && swapRes.data.routes[0];
  record('4. Swapped route works',
    swapRes.status === 200 && !!rs && Math.abs(rs.distance - r.distance) < 0.01,
    `status=${swapRes.status}, distance=${rs && rs.distance}m, steps=${rs && rs.steps ? rs.steps.length : 0}`);

  // 5. Frontend Vite dev server
  const feRes = await request('http://localhost:5173');
  record('5. Vite serves /explore',
    feRes.status === 200 && feRes.raw.includes('id="root"'),
    `status=${feRes.status}, has root=${!!(feRes.raw && feRes.raw.includes('id="root"'))}`);

  const exploreRes = await request('http://localhost:5173/explore');
  record('5b. Vite serves /explore route',
    exploreRes.status === 200 && exploreRes.raw.includes('id="root"'),
    `status=${exploreRes.status}`);

  // 6. Navigation panel module loads
  const navMod = await request('http://localhost:5173/src/components/map/NavigationPanel.tsx');
  record('6. NavigationPanel.tsx loads and exports',
    navMod.status === 200 && navMod.raw.includes('export const NavigationPanel'),
    `status=${navMod.status}, export present=${!!(navMod.raw && navMod.raw.includes('export const NavigationPanel'))}`);

  const mapMod = await request('http://localhost:5173/src/components/map/CampusMap.tsx');
  record('6b. CampusMap.tsx loads and exports',
    mapMod.status === 200 && mapMod.raw.includes('export const CampusMap'),
    `status=${mapMod.status}`);

  // 7. Navigation endpoint error handling (missing coords)
  const errRes = await request('http://127.0.0.1:5000/api/navigation/route');
  record('7. /api/navigation/route rejects missing params',
    errRes.status === 400 || errRes.status === 422,
    `status=${errRes.status}, error=${errRes.data && errRes.data.error ? 'present' : 'n/a'}`);

  // Summary
  console.log('\n=== SUMMARY ===');
  const passed = results.filter(r => r.ok).length;
  console.log(`Passed: ${passed}/${results.length}`);
  results.filter(r => !r.ok).forEach(r => console.log(`  FAILED: ${r.name} - ${r.detail}`));
  process.exit(passed === results.length ? 0 : 1);
})().catch(e => { console.error('FATAL:', e); process.exit(1); });
