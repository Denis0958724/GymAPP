#!/usr/bin/env node
// gym_product: MCP-сервер продакт-менеджера GymAPP (Денис).
// Джерела: docs/proekt-komanda-doslidzhennia.md (вимоги, обмеження, доступність)
// і docs/vymohy/stsenarii-zapusku.md (сценарії запуску тренування за цілями).
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { readRepoFile, lineOf, ok, fail, safe, SourceError } from '../shared/util.js';

const RESEARCH_DOC = 'docs/proekt-komanda-doslidzhennia.md';
const FLOWS_DOC = 'docs/vymohy/stsenarii-zapusku.md';

// ---------- розбір Markdown ----------

// Текст розділу від заголовка до наступного заголовка того самого або вищого рівня.
function section(md, heading) {
  const lines = md.split('\n');
  const level = heading.match(/^#+/)[0].length;
  const start = lines.findIndex((l) => l.trim() === heading);
  if (start < 0) throw new SourceError(`У ${RESEARCH_DOC} немає розділу «${heading}». Документ змінився, оновіть сервер.`);
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const m = lines[i].match(/^(#+)\s/);
    if (m && m[1].length <= level) { end = i; break; }
  }
  return { text: lines.slice(start + 1, end).join('\n'), line: start + 1 };
}

function stripMd(s) {
  return s.replace(/\*\*/g, '').replace(/`/g, '').trim();
}

function parseTable(text) {
  const rows = text.split('\n').filter((l) => l.trim().startsWith('|'));
  if (rows.length < 3) return [];
  const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => stripMd(c));
  const header = cells(rows[0]);
  return rows.slice(2).map((r) => Object.fromEntries(cells(r).map((c, i) => [header[i], c])));
}

function listItems(text, numbered) {
  const re = numbered ? /^\d+\.\s+(.*)$/ : /^-\s+(.*)$/;
  return text.split('\n').map((l) => l.trim().match(re)).filter(Boolean).map((m) => stripMd(m[1]));
}

function boldField(text, name) {
  const m = text.match(new RegExp(`\\*\\*${name}:\\*\\*\\s*(.*)`));
  return m ? stripMd(m[1]) : null;
}

// ---------- get_senior_requirements ----------

function buildRequirements() {
  const md = readRepoFile(RESEARCH_DOC);
  const goal = section(md, '## Ціль проєкту');
  const audience = section(md, '## Цільова аудиторія 60+');
  const a11y = section(md, '### Мінімальні вимоги доступності для GymAPP');
  const demo = section(md, "### Обов'язково в демо");
  const notInDemo = section(md, '### Не робимо в демо');

  const goalParagraph = goal.text.split('\n').find((l) => l.trim() && !l.startsWith('**'));
  const successBlock = goal.text.split('**Критерії успіху:**')[1] || '';
  const mainRule = (audience.text.match(/Головне правило:\s*(.*)/) || [])[1];

  const priorities = parseTable(demo.text).map((row) => ({
    rank: Number(row['#']),
    requirement: row['Що робимо'],
    why: row['Чому (з дослідження)'],
    board_issue: row['Issue на дошці']
  }));

  return {
    source_files: [RESEARCH_DOC],
    project_goal: stripMd(goalParagraph || ''),
    required_functions: boldField(goal.text, "Обов'язкові функції"),
    priority_requirements: priorities,
    constraints: {
      users: boldField(goal.text, 'Обмеження користувачів'),
      main_rule: mainRule ? stripMd(mainRule) : null,
      not_in_demo: listItems(notInDemo.text, false),
      deadline: boldField(goal.text, 'Дедлайн')
    },
    accessibility_criteria: parseTable(a11y.text).map((row) => ({
      requirement: row['Вимога'],
      value: row['Значення'],
      basis: row['На чому базується']
    })),
    success_criteria: listItems(successBlock, true),
    personas: listItems(audience.text, false)
      .filter((p) => /^\S+, \d+\./.test(p))
      .map((p) => {
        const m = p.match(/^(\S+), (\d+)\.\s*(.*)$/);
        return { name: m[1], age: Number(m[2]), summary: m[3] };
      }),
    sources: [
      { section: 'Ціль проєкту', file: RESEARCH_DOC, line: goal.line },
      { section: 'Цільова аудиторія 60+', file: RESEARCH_DOC, line: audience.line },
      { section: 'Мінімальні вимоги доступності', file: RESEARCH_DOC, line: a11y.line },
      { section: "Обов'язково в демо", file: RESEARCH_DOC, line: demo.line },
      { section: 'Не робимо в демо', file: RESEARCH_DOC, line: notInDemo.line }
    ]
  };
}

// ---------- get_workout_flow ----------

function parseFlows() {
  const md = readRepoFile(FLOWS_DOC);
  const headerRe = /^## Ціль `([a-z-]+)`: (.+)$/gm;
  const heads = [...md.matchAll(headerRe)];
  if (heads.length === 0) throw new SourceError(`У ${FLOWS_DOC} не знайдено жодного розділу «## Ціль \`...\`».`);
  const general = listItems(md.slice(0, heads[0].index).split('Загальні правила для всіх цілей:')[1] || '', false);

  const flows = heads.map((h, i) => {
    const body = md.slice(h.index, i + 1 < heads.length ? heads[i + 1].index : md.length);
    const field = (name) => {
      const m = body.match(new RegExp(`- \\*\\*${name}:\\*\\*\\s*(.*)`));
      return m ? stripMd(m[1]) : null;
    };
    const steps = listItems((body.split('### Кроки')[1] || '').split('###')[0], true);
    const criteria = listItems(body.split('### Критерії успіху')[1] || '', false);
    const maxActions = Number(field('Максимум дій до старту'));
    // Дія = крок, де людина щось натискає.
    const actionSteps = steps.filter((s) => /натиснути/i.test(s));
    return {
      goal: h[1],
      title: h[2].trim(),
      persona: field('Для кого'),
      start_from: field('Звідки починаємо'),
      workout_id: field('Тренування'),
      max_actions: Number.isInteger(maxActions) ? maxActions : null,
      steps: steps.map((text, idx) => ({ step: idx + 1, text, is_action: /натиснути/i.test(text) })),
      actions_in_steps: actionSteps.length,
      within_limit: Number.isInteger(maxActions) ? actionSteps.length <= maxActions : false,
      success_criteria: criteria,
      general_rules: general,
      source: { file: FLOWS_DOC, line: lineOf(md, h[0]) }
    };
  });
  return flows;
}

// ---------- сервер ----------

const server = new McpServer({ name: 'gym_product', version: '1.0.0' });

server.registerTool(
  'get_senior_requirements',
  {
    title: 'Вимоги GymAPP для людей 60+',
    description:
      'Повертає пріоритетні вимоги, обмеження, критерії доступності, критерії успіху і персони GymAPP. ' +
      `Дані щоразу читаються з актуального документа ${RESEARCH_DOC} з номерами рядків джерел. Аргументів немає.`,
    inputSchema: {}
  },
  safe(async () => ok(buildRequirements()))
);

server.registerTool(
  'get_workout_flow',
  {
    title: 'Сценарій запуску тренування для цілі',
    description:
      'Повертає кроки запуску тренування для цілі, дозволену кількість дій до старту і критерії успіху. ' +
      `Цілі беруться з ${FLOWS_DOC}: home (вдома з головної), chair (лише на стільці), short (коротке, коли мало часу), resume (продовжити перерване). ` +
      'Невідома ціль повертає помилку зі списком доступних цілей.',
    inputSchema: {
      goal: z
        .string({ error: 'goal має бути рядком, наприклад "home".' })
        .trim()
        .min(1, { error: 'goal не може бути порожнім. Приклад: "home".' })
        .max(40, { error: 'goal задовгий: максимум 40 символів.' })
        .describe('Ідентифікатор цілі латиницею: home, chair, short або resume.')
    }
  },
  safe(async ({ goal }) => {
    const wanted = goal.toLowerCase();
    const flows = parseFlows();
    const flow = flows.find((f) => f.goal === wanted);
    if (!flow) {
      return fail(`Ціль «${goal}» не описана в ${FLOWS_DOC}.`, {
        available_goals: flows.map((f) => ({ goal: f.goal, title: f.title })),
        hint: 'Передайте одну з доступних цілей, наприклад goal="home".'
      });
    }
    return ok(flow);
  })
);

await server.connect(new StdioServerTransport());
console.error('gym_product: MCP-сервер запущено (stdio)');
