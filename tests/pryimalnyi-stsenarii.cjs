// Приймальний сценарій GymAPP (#12, #33) у браузері: телефон 375×667.
// Запуск: python -m http.server 8765 (у корені репозиторію), потім node tests/pryimalnyi-stsenarii.cjs
// Потрібен Playwright: npm i -D playwright && npx playwright install chromium

const { chromium } = require('playwright');
const URL = process.env.GYMAPP_URL || 'http://localhost:8765/app/';
const results = [];
const ok = (name, cond, extra='') => results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
(async () => {
  try {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && m.text() !== 'Failed to load resource: net::ERR_FAILED') errors.push(m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.goto(URL);
  await page.waitForSelector('#home-start-btn');
  const box = await page.locator('#home-start-btn').boundingBox();
  ok('#17 «Почати тренування» видно без прокручування на 375×667', box && box.y + box.height <= 667, `низ кнопки ${box && Math.round(box.y + box.height)} px`);
  ok('Головна: підпис кнопки', (await page.textContent('#home-start-label')).trim() === 'Почати тренування');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  ok('Немає горизонтального скролу (100%)', !overflow);

  await page.click('#home-start-btn');
  await page.waitForSelector('[data-screen="workout"]:not([hidden])');
  ok('Хеш #workout', page.url().endsWith('#workout'));
  const t1 = await page.textContent('#timer-digits'); await page.waitForTimeout(2200); const t2 = await page.textContent('#timer-digits');
  ok('Таймер іде', t1 !== t2, `${t1} → ${t2}`);
  ok('Підпис «Залишилось … »', /^Залишилось/.test(await page.textContent('#timer-meaning')), await page.textContent('#timer-meaning'));

  await page.waitForTimeout(450);
  await page.click('#toggle-pause-btn');
  const p1 = await page.textContent('#timer-digits'); await page.waitForTimeout(2200); const p2 = await page.textContent('#timer-digits');
  ok('Пауза зупиняє таймер', p1 === p2, `${p1} = ${p2}`);
  ok('Пауза: кнопка «Продовжити»', (await page.textContent('#toggle-pause-label')).trim() === 'Продовжити');
  ok('Пауза: текст «Тренування на паузі»', await page.isVisible('#pause-notice'));
  ok('Пауза: видно «На головну»', await page.isVisible('#pause-home-btn'));

  await page.click('#toggle-pause-btn');
  const c1 = await page.textContent('#timer-digits');
  ok('«Продовжити» з того самого місця', c1 === p2 || c1 === p1, `${p2} → ${c1}`);
  await page.waitForTimeout(1500);
  ok('Після «Продовжити» таймер знову йде', (await page.textContent('#timer-digits')) !== c1);

  const ex1 = (await page.textContent('#workout-heading')).trim();
  await page.waitForTimeout(450);
  await page.click('#skip-exercise-btn');
  ok('Пропуск: банер «Вправу пропущено» зі «Скасувати»', await page.isVisible('#undo-banner'), (await page.textContent('#undo-skip-label')).trim());
  ok('Пропуск: лічильник «Вправа 2 з 4»', /Вправа 2 з/.test(await page.textContent('#workout-step-counter')));
  await page.waitForTimeout(450);
  await page.click('#undo-skip-btn');
  ok('«Скасувати» повертає вправу', (await page.textContent('#workout-heading')).trim() === ex1 && !(await page.isVisible('#undo-banner')));

  await page.waitForTimeout(450);
  await page.click('#finish-workout-btn');
  ok('«Завершити» → діалог «Вийти з тренування?»', await page.isVisible('#exit-dialog'));
  const d1 = await page.textContent('#timer-digits'); await page.waitForTimeout(1200);
  ok('Поки відкритий діалог, таймер стоїть', d1 === await page.textContent('#timer-digits'));
  ok('Фокус на «Ні, продовжити»', await page.evaluate(() => document.activeElement && document.activeElement.id) === 'exit-cancel-btn');
  await page.click('#exit-cancel-btn');
  await page.waitForTimeout(1300);
  ok('«Ні, продовжити» закриває діалог і таймер іде', !(await page.isVisible('#exit-dialog')) && d1 !== await page.textContent('#timer-digits'));

  await page.waitForTimeout(450);
  await page.click('#workout-back-btn');
  ok('«Назад» → той самий діалог', await page.isVisible('#exit-dialog'));
  await page.keyboard.press('Escape');
  ok('Esc = «Ні»', !(await page.isVisible('#exit-dialog')));

  await page.goBack();
  await page.waitForTimeout(300);
  ok('Кнопка «Назад» браузера → той самий діалог', await page.isVisible('#exit-dialog'));
  await page.waitForTimeout(450);
  await page.click('#exit-confirm-btn');
  await page.waitForSelector('[data-screen="home"]:not([hidden])');
  ok('«Так, вийти» → головна', page.url().endsWith('#home'));
  ok('Головна: «Продовжити тренування»', (await page.textContent('#home-start-label')).trim() === 'Продовжити тренування');

  await page.reload();
  await page.waitForSelector('#home-start-label');
  ok('Після перезавантаження прогрес на місці', (await page.textContent('#home-start-label')).trim() === 'Продовжити тренування');

  // Finish screen: fresh context, last exercise with 1.5 s left
  const ctxDone = await browser.newContext({ viewport: { width: 375, height: 667 } });
  await ctxDone.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('gymapp:v1', JSON.stringify({ workoutId: 'morning-joints', exerciseIndex: 3, remainingMs: 1500, paused: true, completed: [0,1,2] })); } });
  const pd = await ctxDone.newPage(); await pd.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await pd.goto(URL); await pd.waitForSelector('#home-start-btn');
  await pd.click('#home-start-btn');
  await pd.waitForSelector('[data-screen="done"]:not([hidden])', { timeout: 6000 }).catch(() => {});
  ok('Остання вправа → «Тренування завершено»', await pd.isVisible('#done-heading'), await pd.textContent('#done-exercises-stat'));
  await pd.waitForTimeout(450);
  await pd.click('#done-home-btn');
  await pd.waitForSelector('[data-screen="home"]:not([hidden])');
  ok('Після завершення на головній знову «Почати тренування»', (await pd.textContent('#home-start-label')).trim() === 'Почати тренування');
  await pd.reload(); await pd.waitForSelector('#home-start-btn');
  ok('Після перезавантаження завершене тренування не «воскресає»', (await pd.textContent('#home-start-label')).trim() === 'Почати тренування');

  // Larger text
  const h0 = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#home-heading')).fontSize));
  const b0 = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.body-copy, .meta-value')).fontSize));
  await page.click('#nav-text-btn'); await page.waitForSelector('[data-screen="text"]:not([hidden])');
  await page.waitForTimeout(450);
  await page.click('[data-font-scale="150%"]');
  await page.waitForTimeout(450);
  await page.click('[data-screen="text"] .btn-primary[data-action="go-back"]');
  await page.waitForSelector('[data-screen="home"]:not([hidden])');
  const h1 = await page.evaluate(() => {
    const el = document.querySelector('#home-heading'); return el.getBoundingClientRect().height; });
  const scaled = await page.evaluate(() => {
    const el = document.querySelector('.meta-value'); const r = el.getBoundingClientRect(); return { h: r.height, fs: parseFloat(getComputedStyle(el).fontSize) }; });
  const hBase = await page.evaluate(() => { localStorage.setItem('gymapp:settings:v1', JSON.stringify({fontSize:'100%',contrast:'normal'})); return 0; });
  const page2 = await ctx.newPage(); await page2.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page2.goto(URL); await page2.waitForSelector('#home-start-btn');
  const base = await page2.evaluate(() => { const el = document.querySelector('.meta-value'); return el.getBoundingClientRect().height; });
  ok('«Більший текст» 150% справді збільшує текст', scaled.h > base * 1.3, `висота рядка ${Math.round(base)} → ${Math.round(scaled.h)} px`);
  await page.evaluate(() => localStorage.setItem('gymapp:settings:v1', JSON.stringify({fontSize:'150%',contrast:'normal'})));
  await page.reload(); await page.waitForSelector('#home-start-btn');
  ok('150%: немає горизонтального скролу', !(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)), `${await page.evaluate(() => document.documentElement.scrollWidth)} px`);
  const small = await page2.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => ({ t: e.textContent.trim().slice(0, 30), fs: parseFloat(getComputedStyle(e).fontSize) })).filter(x => x.fs < 18));
  ok('#24 Немає тексту < 18 px на головній', small.length === 0, small.slice(0, 6).map(s => `${s.fs}px «${s.t}»`).join('; '));
  ok('Помилок у консолі немає', errors.length === 0, errors.join(' | '));
  await browser.close();
  } catch (e) { results.push('ERROR ' + e.message.split('\n')[0]); }
  console.log(results.join('\n'));
  const failed = results.filter(r => !r.startsWith('PASS'));
  console.log(`\n${results.length - failed.length} з ${results.length} перевірок пройдено`);
  if (failed.length) process.exitCode = 1;
})();
