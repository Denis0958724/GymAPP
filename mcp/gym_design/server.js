#!/usr/bin/env node
// gym_design: MCP-сервер дизайнерки GymAPP (Ніка).
// Джерела: design/styles.css (токени :root і правила .btn), docs/design-prompt.md (правила команди)
// і docs/proekt-komanda-doslidzhennia.md (мінімум WCAG для зон натискання).
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { readRepoFile, lineOf, ok, safe, SourceError } from '../shared/util.js';

const CSS_FILE = 'design/styles.css';
const RULES_FILE = 'docs/design-prompt.md';
const RESEARCH_DOC = 'docs/proekt-komanda-doslidzhennia.md';

// ---------- розбір CSS ----------

function stripComments(css) {
  // Коментарі замінюємо пробілами того ж розміру, щоб номери рядків не зсувалися.
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}

function parseRules(css) {
  const clean = stripComments(css);
  const rules = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(clean))) {
    const selector = m[1].trim();
    const props = {};
    for (const decl of m[2].split(';')) {
      const i = decl.indexOf(':');
      if (i > 0) props[decl.slice(0, i).trim()] = decl.slice(i + 1).trim();
    }
    rules.push({ selector, props, line: clean.slice(0, m.index + m[0].indexOf(m[1].trim())).split('\n').length });
  }
  return rules;
}

function readDesignSystem() {
  const css = readRepoFile(CSS_FILE);
  const rules = parseRules(css);
  const rule = (selector) => {
    const r = rules.find((x) => x.selector === selector);
    if (!r) throw new SourceError(`У ${CSS_FILE} немає правила «${selector}». Дизайн-система змінилася, оновіть сервер.`);
    return r;
  };
  const root = rule(':root');
  const tokens = Object.fromEntries(Object.entries(root.props).filter(([k]) => k.startsWith('--')));
  const resolve = (value) => value.replace(/var\((--[\w-]+)\)/g, (_, name) => tokens[name] ?? `var(${name})`);
  const tokenOf = (value) => (value.match(/var\((--[\w-]+)\)/) || [])[1] || null;
  return { css, rules, rule, tokens, resolve, tokenOf, rootLine: root.line };
}

function px(value) {
  const m = String(value).match(/^(-?\d+(?:\.\d+)?)px$/);
  return m ? Number(m[1]) : null;
}

// Правила команди з docs/design-prompt.md і дослідження PM.
function readTeamRules() {
  const prompt = readRepoFile(RULES_FILE);
  const research = readRepoFile(RESEARCH_DOC);
  const need = (re, text, file, what) => {
    const m = text.match(re);
    if (!m) throw new SourceError(`У ${file} не знайдено правило «${what}».`);
    return { m, line: lineOf(text, m[0]) };
  };
  const buttons = need(/Кнопки: мінімум (\d+)×(\d+)px, відступи між ними не менше (\d+)px/, prompt, RULES_FILE, 'Кнопки: мінімум …');
  const text = need(/Основний текст від (\d+)px, заголовки від (\d+)px/, prompt, RULES_FILE, 'Основний текст від …');
  const radius = need(/Радіус заокруглень помірний \((\d+)–(\d+)px\)/, prompt, RULES_FILE, 'Радіус заокруглень …');
  const contrast = need(/WCAG AA \((\d+(?:\.\d+)?):1\)/, prompt, RULES_FILE, 'контраст WCAG AA');
  const wcag = need(/мінімум (\d+)×(\d+) px для головних дій, ніде менше (\d+)×(\d+)/, research, RESEARCH_DOC, 'Розмір кнопок');
  return {
    min_button_width: { value: Number(buttons.m[1]), source: `${RULES_FILE}:${buttons.line}` },
    min_button_height: { value: Number(buttons.m[2]), source: `${RULES_FILE}:${buttons.line}` },
    min_gap_between_buttons: { value: Number(buttons.m[3]), source: `${RULES_FILE}:${buttons.line}` },
    min_text_size: { value: Number(text.m[1]), source: `${RULES_FILE}:${text.line}` },
    min_heading_size: { value: Number(text.m[2]), source: `${RULES_FILE}:${text.line}` },
    radius_range: { value: [Number(radius.m[1]), Number(radius.m[2])], source: `${RULES_FILE}:${radius.line}` },
    min_contrast: { value: Number(contrast.m[1]), source: `${RULES_FILE}:${contrast.line}` },
    wcag_main_action_min: { value: Number(wcag.m[1]), source: `${RESEARCH_DOC}:${wcag.line}` },
    wcag_absolute_min: { value: Number(wcag.m[3]), source: `${RESEARCH_DOC}:${wcag.line}` }
  };
}

// ---------- контраст WCAG 2.1 ----------

function luminance(hex) {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;
}

// ---------- get_button_tokens ----------

function buildButtonTokens() {
  const ds = readDesignSystem();
  const team = readTeamRules();
  const btn = ds.rule('.btn');
  const full = ds.rule('.btn-full');
  const primary = ds.rule('.btn-primary');
  const pressed = ds.rule('.btn-primary:active');
  const compact = ds.rule('.btn--compact');
  const body = ds.rules.find((r) => r.selector === 'body' && r.props['font-family']);

  const color = (rule, prop) => ({ token: ds.tokenOf(rule.props[prop]), value: ds.resolve(rule.props[prop]) });
  const bg = color(primary, 'background-color');
  const fg = color(primary, 'color');
  const ratio = contrast(bg.value, fg.value);
  const radiusValue = px(ds.resolve(btn.props['border-radius']));

  // Розбіжності, які видно прямо з токенів (не вигадані: кожна має джерело).
  const notes = [];
  const compactFont = px(compact.props['font-size']);
  if (compactFont !== null && compactFont < team.min_text_size.value) {
    notes.push({
      where: `.btn--compact (${CSS_FILE}:${compact.line})`,
      note: `font-size ${compactFont}px менше за правило «основний текст від ${team.min_text_size.value}px» (${team.min_text_size.source}). Стосується компактних кнопок (фільтри, «Текст», «Допомога»), не головної дії.`,
      is_violation: true
    });
  }
  const btnGap = px(btn.props.gap);
  if (btnGap !== null && btnGap < team.min_gap_between_buttons.value) {
    notes.push({
      where: `.btn gap (${CSS_FILE}:${btn.line})`,
      note: `gap ${btnGap}px це відстань між іконкою і підписом усередині кнопки. Між самими кнопками правило вимагає не менше ${team.min_gap_between_buttons.value}px.`,
      is_violation: false
    });
  }

  return {
    component: 'Головна дія: <button class="btn btn-primary btn-full">, наприклад «Почати тренування»',
    size: {
      min_width_px: px(btn.props['min-width']),
      min_height_px: px(btn.props['min-height']),
      full_width_min_height_px: px(full.props['min-height']),
      width: full.props.width,
      padding: btn.props.padding,
      border: ds.resolve(btn.props.border),
      border_radius_px: radiusValue
    },
    font: {
      family: body ? body.props['font-family'] : null,
      size_px: px(btn.props['font-size']),
      weight: Number(btn.props['font-weight']),
      line_height: Number(btn.props['line-height'])
    },
    colors: {
      background: bg,
      text: fg,
      border: color(primary, 'border-color'),
      pressed_background: color(pressed, 'background-color')
    },
    contrast: {
      text_on_background: ratio,
      required_min: team.min_contrast.value,
      level: ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'не проходить AA'
    },
    spacing: {
      icon_to_label_gap_px: btnGap,
      min_gap_between_buttons_px: team.min_gap_between_buttons.value
    },
    team_rules: team,
    notes,
    sources: [
      `${CSS_FILE}:${ds.rootLine} (:root токени)`,
      `${CSS_FILE}:${btn.line} (.btn)`,
      `${CSS_FILE}:${full.line} (.btn-full)`,
      `${CSS_FILE}:${primary.line} (.btn-primary)`,
      RULES_FILE
    ]
  };
}

// ---------- check_action_button ----------

function checkButton({ width, height, font_size }) {
  const ds = readDesignSystem();
  const team = readTeamRules();
  const btn = ds.rule('.btn');
  const tokenFont = px(btn.props['font-size']);
  const violations = [];
  const warnings = [];

  const checkSide = (name, label, actual, rule) => {
    if (actual < team.wcag_absolute_min.value) {
      violations.push({
        rule: `${name}_wcag_absolute`,
        severity: 'критично',
        actual_px: actual,
        required_px: team.wcag_absolute_min.value,
        message: `${label} ${actual}px менше абсолютного мінімуму WCAG ${team.wcag_absolute_min.value}px. Людина 60+ промахнеться.`,
        source: team.wcag_absolute_min.source
      });
    }
    if (actual < rule.value) {
      violations.push({
        rule: name,
        severity: actual < team.wcag_main_action_min.value ? 'критично' : 'серйозно',
        actual_px: actual,
        required_px: rule.value,
        message: `${label} ${actual}px менше правила команди ${rule.value}px. Збільште на ${Math.round((rule.value - actual) * 10) / 10}px.`,
        source: rule.source
      });
    }
  };

  checkSide('min_width', 'Ширина', width, team.min_button_width);
  checkSide('min_height', 'Висота', height, team.min_button_height);

  if (font_size < team.min_text_size.value) {
    violations.push({
      rule: 'min_font_size',
      severity: 'серйозно',
      actual_px: font_size,
      required_px: team.min_text_size.value,
      message: `Шрифт ${font_size}px менше мінімуму ${team.min_text_size.value}px для тексту. Токен кнопки: ${tokenFont}px.`,
      source: team.min_text_size.source
    });
  } else if (tokenFont !== null && font_size < tokenFont) {
    warnings.push({
      rule: 'button_font_token',
      actual_px: font_size,
      expected_px: tokenFont,
      message: `Шрифт ${font_size}px допустимий, але менший за токен головної кнопки ${tokenFont}px (${CSS_FILE}:${btn.line}).`
    });
  }

  const passed = violations.length === 0;
  return {
    input: { width, height, font_size },
    passed,
    verdict: passed
      ? 'Кнопка відповідає правилам команди для головної дії.'
      : `Кнопка не відповідає правилам: ${violations.length} порушень.`,
    violations,
    warnings,
    checked_against: {
      min_width_px: team.min_button_width.value,
      min_height_px: team.min_button_height.value,
      min_font_size_px: team.min_text_size.value,
      button_font_token_px: tokenFont,
      wcag_absolute_min_px: team.wcag_absolute_min.value
    }
  };
}

// ---------- сервер ----------

const pxNumber = (name, max) =>
  z
    .number({ error: `${name} має бути числом у пікселях, наприклад 56.` })
    .finite({ error: `${name} має бути скінченним числом.` })
    .gt(0, { error: `${name} має бути більше 0 px.` })
    .max(max, { error: `${name} нереалістично великий: максимум ${max} px.` });

const server = new McpServer({ name: 'gym_design', version: '1.0.0' });

server.registerTool(
  'get_button_tokens',
  {
    title: 'Токени головної кнопки GymAPP',
    description:
      'Повертає розміри, шрифт, кольори, контраст і відступи головної дії («Почати тренування») ' +
      `з реальних токенів ${CSS_FILE} і правил команди з ${RULES_FILE}. Аргументів немає.`,
    inputSchema: {}
  },
  safe(async () => ok(buildButtonTokens()))
);

server.registerTool(
  'check_action_button',
  {
    title: 'Перевірка кнопки головної дії',
    description:
      'Порівнює розміри кнопки з правилами команди GymAPP (мінімум 56×56 px, текст від 18 px, абсолютний мінімум WCAG 24 px) ' +
      'і повертає конкретні порушення з джерелом правила. Значення в CSS-пікселях.',
    inputSchema: {
      width: pxNumber('width', 2000).describe('Ширина кнопки в px, наприклад 343.'),
      height: pxNumber('height', 1000).describe('Висота кнопки в px, наприклад 64.'),
      font_size: pxNumber('font_size', 200).describe('Розмір шрифту підпису в px, наприклад 20.')
    }
  },
  safe(async (args) => ok(checkButton(args)))
);

await server.connect(new StdioServerTransport());
console.error('gym_design: MCP-сервер запущено (stdio)');
