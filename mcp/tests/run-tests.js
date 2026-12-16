#!/usr/bin/env node
// Тести трьох MCP-серверів GymAPP через справжній MCP-протокол (stdio).
// Для кожного інструмента: успішний виклик і граничні або неправильні виклики.
// Фактичні відповіді зберігаються в mcp/reports/<сервер>.md і mcp/reports/results.json.
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { connect, call, MCP_DIR } from './client.js';

const REPORTS = path.join(MCP_DIR, 'reports');

const SUITES = {
  gym_product: {
    author: 'Денис (PM)',
    cases: [
      {
        name: 'Вимоги для 60+ з документа',
        kind: 'успішний',
        tool: 'get_senior_requirements',
        args: {},
        expect: (r) => [
          ['немає помилки', !r.isError],
          ['8 пріоритетних вимог з «Обов\'язково в демо»', r.data?.priority_requirements?.length === 8],
          ['є критерій «Розмір кнопок»', r.data?.accessibility_criteria?.some((c) => c.requirement === 'Розмір кнопок')],
          ['4 критерії успіху', r.data?.success_criteria?.length === 4],
          ['3 персони', r.data?.personas?.length === 3]
        ]
      },
      {
        name: 'Зайвий аргумент не ламає інструмент без аргументів',
        kind: 'граничний',
        tool: 'get_senior_requirements',
        args: { anything: 'x' },
        expect: (r) => [['немає помилки', !r.isError], ['вимоги на місці', r.data?.priority_requirements?.length === 8]]
      },
      {
        name: 'Сценарій для goal="home"',
        kind: 'успішний',
        tool: 'get_workout_flow',
        args: { goal: 'home' },
        expect: (r) => [
          ['немає помилки', !r.isError],
          ['максимум 1 дія до старту', r.data?.max_actions === 1],
          ['кроки в межах ліміту', r.data?.within_limit === true],
          ['є крок «Почати тренування»', r.data?.steps?.some((s) => s.text.includes('«Почати тренування»'))],
          ['тренування morning-joints', r.data?.workout_id === 'morning-joints']
        ]
      },
      {
        name: 'Регістр і пробіли: goal=" HOME "',
        kind: 'граничний',
        tool: 'get_workout_flow',
        args: { goal: ' HOME ' },
        expect: (r) => [['немає помилки', !r.isError], ['повернуто home', r.data?.goal === 'home']]
      },
      {
        name: 'Невідома ціль goal="yoga"',
        kind: 'неправильний',
        tool: 'get_workout_flow',
        args: { goal: 'yoga' },
        expect: (r) => [
          ['isError', r.isError],
          ['зрозуміле повідомлення', /Ціль «yoga» не описана/.test(r.text)],
          ['список доступних цілей', r.data?.available_goals?.map((g) => g.goal).join(',') === 'home,chair,short,resume']
        ]
      },
      {
        name: 'Порожня ціль goal=""',
        kind: 'неправильний',
        tool: 'get_workout_flow',
        args: { goal: '' },
        expect: (r) => [['isError', r.isError], ['пояснення українською', /не може бути порожнім/.test(r.text)]]
      },
      {
        name: 'Ціль не рядок goal=42',
        kind: 'неправильний',
        tool: 'get_workout_flow',
        args: { goal: 42 },
        expect: (r) => [['isError', r.isError], ['пояснення про тип', /має бути рядком/.test(r.text)]]
      }
    ]
  },
  gym_design: {
    author: 'Ніка (дизайн)',
    cases: [
      {
        name: 'Токени головної кнопки',
        kind: 'успішний',
        tool: 'get_button_tokens',
        args: {},
        expect: (r) => [
          ['немає помилки', !r.isError],
          ['мінімум 56×56', r.data?.size?.min_width_px === 56 && r.data?.size?.min_height_px === 56],
          ['повна ширина від 64 px', r.data?.size?.full_width_min_height_px === 64],
          ['шрифт 20 px, 700', r.data?.font?.size_px === 20 && r.data?.font?.weight === 700],
          ['фон #1D5A38 з токена --accent-green', r.data?.colors?.background?.value === '#1D5A38' && r.data?.colors?.background?.token === '--accent-green'],
          ['контраст AAA', r.data?.contrast?.level === 'AAA']
        ]
      },
      {
        name: 'Кнопка 20×20 (шрифт 20)',
        kind: 'неправильний',
        tool: 'check_action_button',
        args: { width: 20, height: 20, font_size: 20 },
        expect: (r) => [
          ['не проходить', r.data?.passed === false],
          ['порушена ширина і висота', ['min_width', 'min_height'].every((k) => r.data?.violations?.some((v) => v.rule === k))],
          ['порушено мінімум WCAG 24 px', r.data?.violations?.some((v) => v.rule === 'min_width_wcag_absolute')]
        ]
      },
      {
        name: 'Правильна кнопка 343×64, шрифт 20',
        kind: 'успішний',
        tool: 'check_action_button',
        args: { width: 343, height: 64, font_size: 20 },
        expect: (r) => [['проходить', r.data?.passed === true], ['0 порушень', r.data?.violations?.length === 0]]
      },
      {
        name: 'Рівно на межі 56×56, шрифт 18',
        kind: 'граничний',
        tool: 'check_action_button',
        args: { width: 56, height: 56, font_size: 18 },
        expect: (r) => [
          ['проходить', r.data?.passed === true],
          ['попередження: шрифт менший за токен 20 px', r.data?.warnings?.some((w) => w.rule === 'button_font_token')]
        ]
      },
      {
        name: 'Трохи менше межі: 55.5×56',
        kind: 'граничний',
        tool: 'check_action_button',
        args: { width: 55.5, height: 56, font_size: 20 },
        expect: (r) => [['не проходить', r.data?.passed === false], ['лише ширина', r.data?.violations?.length === 1]]
      },
      {
        name: 'Від\'ємна ширина',
        kind: 'неправильний',
        tool: 'check_action_button',
        args: { width: -5, height: 56, font_size: 20 },
        expect: (r) => [['isError', r.isError], ['пояснення', /більше 0 px/.test(r.text)]]
      },
      {
        name: 'Текст замість числа і пропущений font_size',
        kind: 'неправильний',
        tool: 'check_action_button',
        args: { width: 'велика', height: 56 },
        expect: (r) => [['isError', r.isError], ['пояснення про число', /має бути числом/.test(r.text)]]
      }
    ]
  },
  gym_api: {
    author: 'Nerty677 (фронтенд)',
    cases: [
      {
        name: 'До 5 хв для початківця',
        kind: 'успішний',
        tool: 'find_workouts',
        args: { max_minutes: 5, level: 'beginner' },
        expect: (r) => [
          ['немає помилки', !r.isError],
          ['знайдено 1', r.data?.count === 1],
          ['це quick-five', r.data?.workouts?.[0]?.id === 'quick-five'],
          ['тривалість ≤ 5', r.data?.workouts?.every((w) => w.duration_minutes <= 5)]
        ]
      },
      {
        name: 'Відкрити знайдене за id',
        kind: 'успішний',
        tool: 'workout_details',
        args: { workout_id: 'quick-five' },
        expect: (r) => [
          ['немає помилки', !r.isError],
          ['назва з каталогу', r.data?.title === 'Швидка розминка на 5 хвилин'],
          ['4 вправи по порядку', r.data?.exercises?.map((e) => e.order).join(',') === '1,2,3,4'],
          ['сума вправ = 5 хв', r.data?.duration_matches_exercises === true]
        ]
      },
      {
        name: 'Ліміт менший за найкоротше: 4 хв',
        kind: 'граничний',
        tool: 'find_workouts',
        args: { max_minutes: 4, level: 'beginner' },
        expect: (r) => [
          ['не помилка, а порожній список', !r.isError && r.data?.count === 0],
          ['підказка про найкоротше', /Найкоротше цього рівня триває 5 хв/.test(r.data?.message ?? '')]
        ]
      },
      {
        name: 'Рівно на межі: 12 хв, середній рівень',
        kind: 'граничний',
        tool: 'find_workouts',
        args: { max_minutes: 12, level: 'intermediate' },
        expect: (r) => [['знайдено back-stretch', r.data?.workouts?.map((w) => w.id).join(',') === 'back-stretch']]
      },
      {
        name: 'Невідомий рівень "expert"',
        kind: 'неправильний',
        tool: 'find_workouts',
        args: { max_minutes: 5, level: 'expert' },
        expect: (r) => [['isError', r.isError], ['список рівнів', /beginner \(Початковий\), intermediate \(Середній\)/.test(r.text)]]
      },
      {
        name: 'Дробові хвилини 5.5',
        kind: 'неправильний',
        tool: 'find_workouts',
        args: { max_minutes: 5.5, level: 'beginner' },
        expect: (r) => [['isError', r.isError], ['пояснення', /цілим числом/.test(r.text)]]
      },
      {
        name: 'Невідомий id "yoga-999"',
        kind: 'неправильний',
        tool: 'workout_details',
        args: { workout_id: 'yoga-999' },
        expect: (r) => [
          ['isError', r.isError],
          ['немає вигаданих даних', r.data && !('title' in r.data) && !('exercises' in r.data)],
          ['список наявних id', r.data?.available_ids?.includes('quick-five')]
        ]
      },
      {
        name: 'id з недозволеними символами',
        kind: 'неправильний',
        tool: 'workout_details',
        args: { workout_id: 'Quick Five!' },
        expect: (r) => [['isError', r.isError], ['пояснення формату', /малі латинські літери/.test(r.text)]]
      }
    ]
  }
};

function mdEscape(s) {
  return String(s).replace(/\|/g, '\\|');
}

const started = new Date();
const allResults = {};
let failedTotal = 0;

for (const [serverName, suite] of Object.entries(SUITES)) {
  const client = await connect(serverName);
  const { tools } = await client.listTools();
  const results = [];
  for (const c of suite.cases) {
    const r = await call(client, c.tool, c.args);
    const checks = c.expect(r).map(([label, passed]) => ({ label, passed: Boolean(passed) }));
    const passed = checks.every((x) => x.passed);
    if (!passed) failedTotal++;
    results.push({ ...c, expect: undefined, passed, checks, isError: r.isError, response: r.data ?? r.text });
    console.log(`${passed ? 'PASS' : 'FAIL'}  ${serverName}.${c.tool}  ${c.name}`);
    for (const ch of checks.filter((x) => !x.passed)) console.log(`      не виконано: ${ch.label}`);
  }
  await client.close();
  allResults[serverName] = { tools: tools.map((t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })), results };

  // Markdown-звіт для людей.
  const ok = results.filter((r) => r.passed).length;
  let md = `# Тест ${serverName}\n\n`;
  md += `Автор сервера: ${suite.author}. Запуск: ${started.toISOString()}. Команда: \`cd mcp && npm test\`.\n\n`;
  md += `Результат: **${ok} з ${results.length}** викликів поводяться як очікується.\n\n`;
  md += `## Інструменти\n\n`;
  for (const t of tools) md += `- \`${t.name}\`: ${t.description}\n`;
  md += `\n## Виклики\n\n| # | Вид | Інструмент | Аргументи | isError | Результат |\n|---|---|---|---|---|---|\n`;
  results.forEach((r, i) => {
    md += `| ${i + 1} | ${r.kind} | \`${r.tool}\` | \`${mdEscape(JSON.stringify(r.args))}\` | ${r.isError} | ${r.passed ? 'PASS' : 'FAIL'}: ${mdEscape(r.name)} |\n`;
  });
  md += `\n## Фактичні відповіді\n\n`;
  results.forEach((r, i) => {
    md += `### ${i + 1}. ${r.name}\n\n`;
    md += `Виклик: \`${r.tool}(${JSON.stringify(r.args)})\`\n\n`;
    md += `Перевірки: ${r.checks.map((c) => `${c.passed ? '✔' : '✘'} ${c.label}`).join('; ')}\n\n`;
    md += '```json\n' + (typeof r.response === 'string' ? r.response : JSON.stringify(r.response, null, 2)) + '\n```\n\n';
  });
  mkdirSync(REPORTS, { recursive: true });
  writeFileSync(path.join(REPORTS, `${serverName}.md`), md);
}

writeFileSync(
  path.join(REPORTS, 'results.json'),
  JSON.stringify({ run_at: started.toISOString(), node: process.version, servers: allResults }, null, 2) + '\n'
);

const total = Object.values(allResults).reduce((s, x) => s + x.results.length, 0);
console.log(`\n${total - failedTotal} з ${total} викликів пройдено. Звіти: mcp/reports/`);
process.exit(failedTotal ? 1 : 0);
