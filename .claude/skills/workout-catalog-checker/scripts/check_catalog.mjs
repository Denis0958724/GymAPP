#!/usr/bin/env node
// Перевірка всього каталогу GymAPP за алгоритмом Skill workout-catalog-checker:
// дані беруться через MCP gym_api, потім звіряються з сайтом на 375×667 (Playwright).
//
// Запуск з кореня репозиторію (сайт має бути піднятий: python -m http.server 8765):
//   node .claude/skills/workout-catalog-checker/scripts/check_catalog.mjs
// Результат: docs/skills/workout-catalog-checker/Catalog_Check_Report.md і скріншоти поруч.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, call } from '../../../../mcp/tests/client.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const OUT = path.join(ROOT, 'docs/skills/workout-catalog-checker');
const SHOTS = path.join(OUT, 'screenshots');
const SITE = process.env.GYMAPP_URL || 'http://localhost:8765/app/';
mkdirSync(SHOTS, { recursive: true });

const CHAIR_LABELS = ['Можна сидячи', 'Лише на стільці'];
const MEDICAL = /лікує|вилікує|гарантує|зменшить ризик|позбавить/i;
const rows = [];      // таблиця «MCP vs сайт»
const findings = [];  // розбіжності
const calls = [];     // фактичні виклики MCP
const log = (s) => console.log(s);

function minutesText(n) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} хвилина`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} хвилини`;
  return `${n} хвилин`;
}
function exercisesText(n) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} вправа`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} вправи`;
  return `${n} вправ`;
}
function mmss(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

// ---------- 1. Дані через MCP gym_api ----------
const api = await connect('gym_api');
async function mcp(tool, args) {
  const r = await call(api, tool, args);
  calls.push({ tool, args, isError: r.isError, summary: r.isError ? r.data?.error ?? r.text : null });
  return r;
}

const workouts = [];
for (const level of ['beginner', 'intermediate']) {
  const r = await mcp('find_workouts', { max_minutes: 180, level });
  calls.at(-1).summary = `${r.data.count}: ${r.data.workouts.map((w) => w.id).join(', ')}`;
  for (const w of r.data.workouts) workouts.push(w.id);
}
const details = [];
for (const id of workouts) {
  const d = (await mcp('workout_details', { workout_id: id })).data;
  calls.at(-1).summary = `${d.title}, ${d.duration_minutes} хв, ${d.exercises.length} вправ, сума ${d.exercises_total_seconds} с`;
  details.push(d);
  if (!d.duration_matches_exercises) {
    findings.push({ severity: 'серйозно', where: `app/data.js, ${id}`, issue: `Тривалість ${d.duration_minutes} хв не дорівнює сумі вправ ${d.exercises_total_seconds} с.` });
  }
  for (const e of d.exercises) {
    if (!CHAIR_LABELS.includes(e.chair)) findings.push({ severity: 'серйозно', where: `app/data.js, ${id}/${e.id}`, issue: `Немає позначки «Можна сидячи» / «Лише на стільці» (є «${e.chair}»).` });
  }
  const texts = [d.title, d.description, ...d.exercises.flatMap((e) => [e.title, e.how_to])];
  for (const t of texts) {
    if (/[A-Za-z]/.test(t)) findings.push({ severity: 'низько', where: `app/data.js, ${id}`, issue: `Латиниця в тексті для людини: «${t}».` });
    if (MEDICAL.test(t)) findings.push({ severity: 'серйозно', where: `app/data.js, ${id}`, issue: `Схоже на медичну обіцянку: «${t}».` });
  }
}

// Граничні виклики: порожній результат і невідомий id не повинні давати вигаданих даних.
const empty = await mcp('find_workouts', { max_minutes: 4, level: 'beginner' });
calls.at(-1).summary = empty.data.message;
const unknown = await mcp('workout_details', { workout_id: 'yoga-999' });
calls.at(-1).summary = unknown.data?.error;
await api.close();

// ---------- 2. Звірка із сайтом ----------
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
async function openExercises() {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(SITE);
  await page.locator('#home-pick-btn').click();
  await page.locator('.program-card').first().waitFor({ state: 'visible' });
  return page;
}
function compare(workout, what, mcpValue, siteValue, match) {
  rows.push({ workout, what, mcp: String(mcpValue), site: String(siteValue), match });
  log(`${match ? '✔' : '✘'} ${workout}: ${what}: MCP «${mcpValue}», сайт «${siteValue}»`);
  if (!match) findings.push({ severity: 'серйозно', where: `сайт, ${workout}`, issue: `${what}: MCP «${mcpValue}», сайт «${siteValue}».` });
}

try {
  let page = await openExercises();
  const total = await page.locator('.program-card').count();
  const result = (await page.locator('#exercises-filter-result').innerText()).trim();
  compare('каталог', 'Кількість карток', details.length, `${total} («${result}»)`, total === details.length);
  await page.screenshot({ path: path.join(SHOTS, '01-spysok-trenuvan.png') });

  await page.locator('#filter-chair-btn').click();
  const chairOnly = details.filter((d) => d.chair === 'Лише на стільці').map((d) => d.title).sort();
  const chairCards = (await page.locator('.program-card h2').allInnerTexts()).map((t) => t.trim()).sort();
  compare('фільтр «Лише на стільці»', 'Картки', chairOnly.join('; '), chairCards.join('; '), chairOnly.join() === chairCards.join());
  await page.screenshot({ path: path.join(SHOTS, '02-filtr-lyshe-na-stiltsi.png') });
  await page.context().close();

  for (const d of details) {
    page = await openExercises();
    const card = page.locator('.program-card', { has: page.getByRole('heading', { name: d.title, exact: true }) });
    const found = await card.count();
    compare(d.id, 'Картка з назвою', d.title, found ? d.title : 'не знайдено', found === 1);
    if (!found) { await page.context().close(); continue; }
    const badges = (await card.locator('.program-badges').innerText()).replace(/\s+/g, ' ').trim();
    compare(d.id, 'Тривалість', minutesText(d.duration_minutes), badges, badges.includes(minutesText(d.duration_minutes)));
    compare(d.id, 'Кількість вправ', exercisesText(d.exercises.length), badges, badges.includes(exercisesText(d.exercises.length)));
    compare(d.id, 'Рівень', `Рівень: ${d.level_label}`, badges, badges.includes(`Рівень: ${d.level_label}`));
    await card.getByRole('button').click();
    await page.locator('#workout-step-counter').waitFor({ state: 'visible' });
    const counter = (await page.locator('#workout-step-counter').innerText()).trim();
    const heading = (await page.locator('#workout-heading').innerText()).trim();
    const digits = (await page.locator('#timer-digits').innerText()).trim();
    const [mm, ss] = digits.split(':').map(Number);
    const first = d.exercises[0];
    compare(d.id, 'Лічильник', `Вправа 1 з ${d.exercises.length}`, counter, counter === `Вправа 1 з ${d.exercises.length}`);
    compare(d.id, 'Перша вправа', first.title, heading, heading === first.title);
    const diff = first.duration_seconds - (mm * 60 + ss);
    compare(d.id, 'Таймер першої вправи', mmss(first.duration_seconds), digits, diff >= 0 && diff <= 3);
    if (d.id === 'quick-five') await page.screenshot({ path: path.join(SHOTS, '03-quick-five-vprava-1.png') });
    await page.context().close();
  }
} finally {
  await browser.close();
}

// ---------- 3. Звіт ----------
const ok = rows.filter((r) => r.match).length;
let md = `# Перевірка каталогу тренувань (Skill workout-catalog-checker)\n\n`;
md += `Дата: ${new Date().toISOString().slice(0, 10)}. Сайт: ${SITE}, екран 375×667. Дані: MCP \`gym_api\` (читає \`app/data.js\`).\n\n`;
md += `Команда: \`node .claude/skills/workout-catalog-checker/scripts/check_catalog.mjs\`\n\n`;
md += `**Результат:** ${ok} з ${rows.length} збігів MCP і сайту, знахідок у даних: ${findings.length}.\n\n`;
md += `## Виклики MCP gym_api (${calls.length})\n\n| # | Виклик | isError | Що повернув |\n|---|---|---|---|\n`;
calls.forEach((c, i) => { md += `| ${i + 1} | \`${c.tool}(${JSON.stringify(c.args)})\` | ${c.isError} | ${String(c.summary).replace(/\|/g, '\\|')} |\n`; });
md += `\n## Каталог\n\n| id | Назва | Хв | Сума вправ, с | Рівень | Вправ | Стілець |\n|---|---|---|---|---|---|---|\n`;
for (const d of details) md += `| \`${d.id}\` | ${d.title} | ${d.duration_minutes} | ${d.exercises_total_seconds} | ${d.level_label} | ${d.exercises.length} | ${d.chair} |\n`;
md += `\n## MCP проти сайту\n\n| Тренування | Що | MCP | Сайт | Збіг |\n|---|---|---|---|---|\n`;
for (const r of rows) md += `| ${r.workout} | ${r.what} | ${r.mcp.replace(/\|/g, '\\|')} | ${r.site.replace(/\|/g, '\\|')} | ${r.match ? '✔' : '✘'} |\n`;
md += `\n## Знахідки в даних\n\n`;
md += findings.length ? findings.map((f) => `- **${f.severity}**, ${f.where}: ${f.issue}`).join('\n') + '\n' : 'Немає: тривалості збігаються з сумою вправ, у кожної вправи є позначка стільця, латиниці й медичних обіцянок у текстах немає.\n';
md += `\n## Скріншоти\n\n- ![Список тренувань](screenshots/01-spysok-trenuvan.png)\n- ![Фільтр «Лише на стільці»](screenshots/02-filtr-lyshe-na-stiltsi.png)\n- ![Швидка розминка, вправа 1](screenshots/03-quick-five-vprava-1.png)\n`;
writeFileSync(path.join(OUT, 'Catalog_Check_Report.md'), md);
log(`\n${ok} з ${rows.length} збігів, знахідок: ${findings.length}. Звіт: docs/skills/workout-catalog-checker/Catalog_Check_Report.md`);
process.exit(ok === rows.length ? 0 : 1);
