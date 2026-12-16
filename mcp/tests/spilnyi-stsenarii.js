#!/usr/bin/env node
// Спільний сценарій для захисту: агент бере вимоги (gym_product), перевіряє кнопку старту (gym_design),
// знаходить коротке тренування (gym_api) і порівнює все це з готовим сайтом.
//
// Запуск (з кореня репозиторію):
//   python -m http.server 8765          # у окремому терміналі
//   cd mcp && npm run scenario
// Інша адреса сайту: GYMAPP_URL=https://denis0958724.github.io/GymAPP/app/ npm run scenario
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { connect, call, MCP_DIR } from './client.js';

const SITE = process.env.GYMAPP_URL || 'http://localhost:8765/app/';
const REPORTS = path.join(MCP_DIR, 'reports');
const SHOTS = path.join(REPORTS, 'screenshots');
mkdirSync(SHOTS, { recursive: true });

const log = [];
const rows = [];
function step(title, detail) {
  log.push({ title, detail });
  console.log(`\n▶ ${title}`);
  if (detail) console.log(`  ${detail}`);
}
function compare(what, agent, site, match) {
  rows.push({ what, agent: String(agent), site: String(site), match: Boolean(match) });
  console.log(`  ${match ? '✔' : '✘'} ${what}: агент «${agent}», сайт «${site}»`);
}

// ---------- 1. Три MCP-сервери ----------

const product = await connect('gym_product');
const design = await connect('gym_design');
const api = await connect('gym_api');

step('gym_product.get_senior_requirements()');
const req = (await call(product, 'get_senior_requirements')).data;
const sizeRule = req.accessibility_criteria.find((c) => c.requirement === 'Розмір кнопок');
console.log(`  Ціль: ${req.project_goal}`);
console.log(`  Вимога №1: ${req.priority_requirements[0].requirement}`);
console.log(`  Розмір кнопок: ${sizeRule.value}`);

step('gym_product.get_workout_flow("home") і ("short")');
const homeFlow = (await call(product, 'get_workout_flow', { goal: 'home' })).data;
const shortFlow = (await call(product, 'get_workout_flow', { goal: 'short' })).data;
console.log(`  home: максимум ${homeFlow.max_actions} дія, кроки: ${homeFlow.steps.map((s) => s.text).join(' → ')}`);
console.log(`  short: максимум ${shortFlow.max_actions} дії`);

step('gym_design.get_button_tokens()');
const tokens = (await call(design, 'get_button_tokens')).data;
console.log(`  мінімум ${tokens.size.min_width_px}×${tokens.size.min_height_px}, повна ширина від ${tokens.size.full_width_min_height_px}px, шрифт ${tokens.font.size_px}px, фон ${tokens.colors.background.value}, контраст ${tokens.contrast.text_on_background}:1`);

step('gym_api.find_workouts(max_minutes=5, level="beginner")');
const found = (await call(api, 'find_workouts', { max_minutes: 5, level: 'beginner' })).data;
console.log(`  ${found.message} ${found.workouts.map((w) => `${w.id} (${w.duration_minutes} хв)`).join(', ')}`);
const workoutId = found.workouts[0]?.id;
if (!workoutId) {
  console.error('Каталог не має тренування до 5 хв для початківця: сценарій зупинено.');
  process.exit(1);
}

step(`gym_api.workout_details("${workoutId}")`);
const details = (await call(api, 'workout_details', { workout_id: workoutId })).data;
console.log(`  ${details.title}: ${details.exercises.map((e) => `${e.order}. ${e.title} (${e.duration_seconds} с)`).join('; ')}`);

// ---------- 2. Порівняння з сайтом ----------

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.log('\nPlaywright не встановлено: порівняйте з сайтом вручну за кроками вище або виконайте `npm i -D playwright` і `npx playwright install chromium`.');
  process.exit(0);
}

const browser = await chromium.launch();
const newPage = async () => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(SITE);
  await page.locator('#home-start-btn').waitFor();
  return page;
};

try {
  step(`Сайт ${SITE}: головна, кнопка «Почати тренування» (375×667)`);
  let page = await newPage();
  const btn = page.locator('#home-start-btn');
  const box = await btn.boundingBox();
  const fontSize = await btn.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const bg = await btn.evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.screenshot({ path: path.join(SHOTS, '01-holovna-knopka-start.png') });

  const check = (await call(design, 'check_action_button', {
    width: Math.round(box.width * 10) / 10,
    height: Math.round(box.height * 10) / 10,
    font_size: fontSize
  })).data;
  compare('Кнопка старту проходить правила дизайну', 'так', check.passed ? `так, ${Math.round(box.width)}×${Math.round(box.height)}, шрифт ${fontSize}px` : check.verdict, check.passed);
  compare('Висота кнопки ≥ токена .btn-full', `${tokens.size.full_width_min_height_px}px`, `${Math.round(box.height)}px`, box.height >= tokens.size.full_width_min_height_px);
  const hex = '#' + bg.match(/\d+/g).slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('').toUpperCase();
  compare('Колір кнопки = токен --accent-green', tokens.colors.background.value, hex, hex === tokens.colors.background.value.toUpperCase());
  compare('Кнопку видно без прокручування (вимога PM)', '≤ 667px', `${Math.round(box.y + box.height)}px`, box.y + box.height <= 667);

  step('Сайт: ціль home, рахуємо дії до старту');
  await btn.click();
  await page.locator('#workout-step-counter').waitFor({ state: 'visible' });
  compare('Дій до старту (home)', `≤ ${homeFlow.max_actions}`, '1', 1 <= homeFlow.max_actions);
  compare('Таймер іде, видно «Пауза»', 'так', (await page.locator('#toggle-pause-btn').isVisible()) ? 'так' : 'ні', await page.locator('#toggle-pause-btn').isVisible());
  await page.locator('#toggle-pause-btn').click();
  await page.locator('#pause-home-btn').waitFor({ state: 'visible' });
  await page.locator('#pause-home-btn').click();
  await page.locator('#exit-confirm-btn').waitFor({ state: 'visible' });
  await page.locator('#exit-confirm-btn').click();
  const backHome = await page.locator('#home-start-btn').waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false);
  await page.waitForFunction(() => document.querySelector('#home-start-btn')?.innerText.includes('Продовжити'), null, { timeout: 5000 }).catch(() => {});
  const resumeLabel = (await page.locator('#home-start-btn').innerText()).trim();
  await page.screenshot({ path: path.join(SHOTS, '04-pislia-vykhodu-prodovzhyty.png') });
  compare('Назад на головну за 3 дії (Пауза → На головну → Так, вийти)', 'так', backHome ? 'так' : 'ні', backHome);
  compare('Після виходу є «Продовжити тренування»', 'Продовжити тренування', resumeLabel, resumeLabel.includes('Продовжити тренування'));
  await page.context().close();

  step(`Сайт: ціль short, тренування «${details.title}»`);
  page = await newPage();
  let actions = 0;
  await page.locator('#home-pick-btn').click(); actions++;
  const card = page.locator('.program-card', { has: page.getByRole('heading', { name: details.title, exact: true }) });
  const cardCount = await card.first().waitFor({ state: 'visible', timeout: 5000 }).then(() => card.count(), () => 0);
  compare('Картка тренування з gym_api є на сайті', details.title, cardCount ? details.title : 'не знайдено', cardCount === 1);
  const badges = (await card.locator('.program-badges').innerText()).replace(/\s+/g, ' ');
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(SHOTS, '02-kartka-5-khvylyn.png') });
  compare('Тривалість на картці', `${details.duration_minutes} хв`, badges, badges.includes(`${details.duration_minutes} хвилин`));
  compare('Рівень на картці', details.level_label, badges, badges.includes(`Рівень: ${details.level_label}`));
  compare('Кількість вправ на картці', details.exercises.length, badges, badges.includes(`${details.exercises.length} вправ`));
  await card.getByRole('button').click(); actions++;
  await page.locator('#workout-step-counter').waitFor({ state: 'visible' });
  compare('Дій до старту (short)', `≤ ${shortFlow.max_actions}`, actions, actions <= shortFlow.max_actions);
  const counter = (await page.locator('#workout-step-counter').innerText()).trim();
  const heading = (await page.locator('#workout-heading').innerText()).trim();
  const digits = (await page.locator('#timer-digits').innerText()).trim();
  await page.screenshot({ path: path.join(SHOTS, '03-trenuvannia-vprava-1.png') });
  compare('Лічильник вправ', `Вправа 1 з ${details.exercises.length}`, counter, counter === `Вправа 1 з ${details.exercises.length}`);
  compare('Перша вправа', details.exercises[0].title, heading, heading === details.exercises[0].title);
  const sec = details.exercises[0].duration_seconds;
  const expected = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  const [mm, ss] = digits.split(':').map(Number);
  compare('Таймер першої вправи', expected, digits, sec - (mm * 60 + ss) >= 0 && sec - (mm * 60 + ss) <= 3);
  await page.context().close();
} finally {
  await browser.close();
  await Promise.all([product.close(), design.close(), api.close()]);
}

// ---------- 3. Звіт ----------

const passed = rows.filter((r) => r.match).length;
let md = `# Спільний сценарій: три MCP-сервери і сайт\n\n`;
md += `Запуск: ${new Date().toISOString()}. Сайт: ${SITE}. Екран 375×667. Команда: \`cd mcp && npm run scenario\`.\n\n`;
md += `Результат: **${passed} з ${rows.length}** збігів між відповідями MCP і сайтом.\n\n`;
md += `## Що отримав агент\n\n`;
md += `1. **gym_product.get_senior_requirements()**: ціль «${req.project_goal}». Вимога №1: ${req.priority_requirements[0].requirement}. Розмір кнопок: ${sizeRule.value}.\n`;
md += `2. **gym_product.get_workout_flow("home")**: максимум ${homeFlow.max_actions} дія; ${homeFlow.steps.map((s) => s.text).join(' → ')}\n`;
md += `3. **gym_product.get_workout_flow("short")**: максимум ${shortFlow.max_actions} дії.\n`;
md += `4. **gym_design.get_button_tokens()**: мінімум ${tokens.size.min_width_px}×${tokens.size.min_height_px} px, повна ширина від ${tokens.size.full_width_min_height_px} px, шрифт ${tokens.font.size_px} px, фон ${tokens.colors.background.value}, текст ${tokens.colors.text.value}, контраст ${tokens.contrast.text_on_background}:1 (${tokens.contrast.level}).\n`;
md += `5. **gym_api.find_workouts(5, "beginner")**: ${found.workouts.map((w) => `\`${w.id}\` ${w.title}, ${w.duration_minutes} хв`).join('; ')}.\n`;
md += `6. **gym_api.workout_details("${workoutId}")**: ${details.exercises.map((e) => `${e.order}. ${e.title} (${e.duration_seconds} с)`).join('; ')}.\n\n`;
md += `## Порівняння з сайтом\n\n| Що перевіряємо | Каже MCP | Показує сайт | Збіг |\n|---|---|---|---|\n`;
for (const r of rows) md += `| ${r.what} | ${r.agent.replace(/\|/g, '\\|')} | ${r.site.replace(/\|/g, '\\|')} | ${r.match ? '✔' : '✘'} |\n`;
md += `\n## Скріншоти\n\n`;
md += `- ![Головна, кнопка старту](screenshots/01-holovna-knopka-start.png)\n`;
md += `- ![Картка 5-хвилинного тренування](screenshots/02-kartka-5-khvylyn.png)\n`;
md += `- ![Екран тренування, вправа 1](screenshots/03-trenuvannia-vprava-1.png)\n`;
md += `- ![Після виходу: «Продовжити тренування»](screenshots/04-pislia-vykhodu-prodovzhyty.png)\n`;
writeFileSync(path.join(REPORTS, 'spilnyi-stsenarii.md'), md);

console.log(`\n${passed} з ${rows.length} збігів. Звіт: mcp/reports/spilnyi-stsenarii.md`);
process.exit(passed === rows.length ? 0 : 1);
