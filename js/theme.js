// 白天用浅色，日落后用深色，日出再变回浅色。
// 不请求定位：按访客电脑的时区取一个代表城市（纬度 经度），算出此刻太阳的高度。
// 想直接看某一种：在网址后面加 ?mode=day 或 ?mode=night
// 动效跟随系统的“动画效果”设置；系统关了动画但想看动效，加 ?motion=on
(() => {
  const cities = {
    Europe: 'Stockholm 57.7 12,Berlin 52.5 13.4,Oslo 59.9 10.8,Copenhagen 55.7 12.6,Helsinki 60.2 25,London 51.5 -.1,Dublin 53.3 -6.3,Lisbon 38.7 -9.1,Madrid 40.4 -3.7,Paris 48.9 2.3,Brussels 50.8 4.3,Amsterdam 52.4 4.9,Luxembourg 49.6 6.1,Zurich 47.4 8.5,Rome 41.9 12.5,Vienna 48.2 16.3,Prague 50.1 14.4,Bratislava 48.2 17.1,Budapest 47.5 19.1,Warsaw 52.2 21,Ljubljana 46.1 14.5,Zagreb 45.8 16,Sarajevo 43.9 18.4,Belgrade 44.8 20.5,Skopje 42 21.4,Tirane 41.3 19.8,Athens 38 23.7,Sofia 42.7 23.3,Bucharest 44.4 26.1,Chisinau 47 28.8,Kiev 50.4 30.5,Kyiv 50.4 30.5,Minsk 53.9 27.6,Vilnius 54.7 25.3,Riga 57 24.1,Tallinn 59.4 24.8,Moscow 55.8 37.6,Istanbul 41 29,Malta 35.9 14.5',
    Asia: 'Shanghai 31.2 121.5,Urumqi 43.8 87.6,Hong_Kong 22.3 114.2,Macau 22.2 113.5,Taipei 25 121.5,Tokyo 35.7 139.7,Seoul 37.6 127,Singapore 1.3 103.9,Kuala_Lumpur 3.2 101.7,Jakarta -6.2 106.8,Bangkok 13.8 100.5,Ho_Chi_Minh 10.8 106.7,Saigon 10.8 106.7,Manila 14.6 121,Calcutta 22.6 78,Kolkata 22.6 78,Karachi 24.9 67,Dhaka 23.7 90.4,Colombo 6.9 79.9,Kathmandu 27.7 85.3,Katmandu 27.7 85.3,Tashkent 41.3 69.3,Almaty 43.3 76.9,Dubai 25.3 55.3,Riyadh 24.6 46.7,Qatar 25.3 51.5,Tehran 35.7 51.4,Baghdad 33.3 44.4,Jerusalem 31.8 35.2,Beirut 33.9 35.5,Yekaterinburg 56.9 60.6,Novosibirsk 55 82.9,Vladivostok 43.2 131.9',
    America: 'New_York 40.7 -74,Toronto 43.7 -79.4,Detroit 42.3 -83,Chicago 41.9 -87.6,Winnipeg 49.9 -97.1,Denver 39.7 -105,Edmonton 53.5 -113.5,Phoenix 33.4 -112.1,Los_Angeles 34.1 -118.2,Vancouver 49.3 -123.1,Anchorage 61.2 -149.9,Halifax 44.6 -63.6,St_Johns 47.6 -52.7,Mexico_City 19.4 -99.1,Bogota 4.6 -74.1,Lima -12 -77,Caracas 10.5 -66.9,Santiago -33.5 -70.7,Buenos_Aires -34.6 -58.4,Sao_Paulo -23.5 -46.6,Montevideo -34.9 -56.2',
    Australia: 'Sydney -33.9 151.2,Melbourne -37.8 145,Brisbane -27.5 153,Adelaide -34.9 138.6,Perth -32 115.9,Hobart -42.9 147.3,Darwin -12.5 130.8',
    Pacific: 'Auckland -36.9 174.8,Honolulu 21.3 -157.9',
    Atlantic: 'Reykjavik 64.1 -21.9,Canary 28.1 -15.4',
    Africa: 'Cairo 30 31.2,Johannesburg -26.2 28,Lagos 6.5 3.4,Nairobi -1.3 36.8,Casablanca 33.6 -7.6,Algiers 36.8 3,Tunis 36.8 10.2,Addis_Ababa 9 38.7'
  };

  function place() {
    let zone = '';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
    // 地区没设成瑞典的 Windows 会把瑞典时间报成柏林，语言里有瑞典语就按瑞典算
    if (zone === 'Europe/Berlin' && (navigator.languages || []).some(l => /^sv/i.test(l))) zone = 'Europe/Stockholm';
    const [area, city] = [zone.split('/')[0], zone.split('/').pop()];
    const row = (cities[area] || '').split(',').find(r => r.split(' ')[0] === city);
    if (row) return row.split(' ').slice(1).map(Number);
    // 表里没有的时区：经度按和 UTC 的时差估算，纬度按有没有夏令时估算
    const y = new Date().getFullYear(), jan = -new Date(y, 0, 1).getTimezoneOffset(), jul = -new Date(y, 6, 1).getTimezoneOffset();
    return [jan === jul ? 15 : jan < jul ? 45 : -35, Math.min(jan, jul) / 4];
  }

  // 太阳中心低于地平线 0.833 度就是日落（已算上大气折射和太阳半径）
  function isNight(ms, lat, lon) {
    const R = Math.PI / 180, d = ms / 864e5 - 10957.5;
    const g = (357.529 + .98560028 * d) * R, L = (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = 23.439 * R;
    const dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    const hour = (280.46062 + 360.98564737 * d + lon) * R - ra;
    return Math.sin(lat * R) * Math.sin(dec) + Math.cos(lat * R) * Math.cos(dec) * Math.cos(hour) < Math.sin(-.833 * R);
  }

  const [lat, lon] = place(), query = new URLSearchParams(location.search), forced = query.get('mode');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = () => document.documentElement.dataset.motion = query.get('motion') === 'on' || !calm.matches ? 'on' : 'off';
  motion(); calm.addEventListener('change', motion);
  function apply() {
    const night = forced === 'night' || (forced !== 'day' && isNight(Date.now(), lat, lon));
    const root = document.documentElement, next = night ? 'night' : 'day';
    if (root.dataset.theme === next) return;
    const set = () => {
      root.dataset.theme = next;
      document.querySelector('meta[name="theme-color"]').content = night ? '#1d1d1f' : '#c9dded';   // 手机浏览器顶栏的颜色
    };
    // 页面开着时遇到日出日落，整页柔和地过渡；刚打开时直接显示
    if (root.dataset.theme && document.startViewTransition && root.dataset.motion === 'on') document.startViewTransition(set); else set();
  }
  apply();
  setInterval(apply, 60000);   // 页面一直开着，到点也会切换
  document.addEventListener('visibilitychange', apply);
})();
