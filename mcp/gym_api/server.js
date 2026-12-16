#!/usr/bin/env node
// gym_api: MCP-сервер фронтенд-розробника GymAPP (Nerty677).
// Джерело: app/data.js, той самий модуль, який імпортує сайт (app/app.js).
// Окремих «демо-даних» тут немає: змінюється каталог на сайті, змінюються відповіді сервера.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { repoPath, ok, fail, safe } from '../shared/util.js';

const CATALOG_FILE = 'app/data.js';
const SITE_URL = 'https://denis0958724.github.io/GymAPP/app/';

const { WORKOUTS, LEVELS } = await import(pathToFileURL(repoPath(CATALOG_FILE)).href);
const LEVEL_KEYS = Object.keys(LEVELS);
const levelList = LEVEL_KEYS.map((k) => `${k} (${LEVELS[k]})`).join(', ');

function summary(w) {
  return {
    id: w.id,
    title: w.title,
    duration_minutes: w.durationMinutes,
    level: w.level,
    level_label: w.levelLabel,
    pace: w.pace,
    chair: w.chairLabel,
    exercises_count: w.exercises.length,
    recommended_today: w.recommended
  };
}

const server = new McpServer({ name: 'gym_api', version: '1.0.0' });

server.registerTool(
  'find_workouts',
  {
    title: 'Пошук тренувань у каталозі GymAPP',
    description:
      `Фільтрує каталог сайту (${CATALOG_FILE}) за максимальною тривалістю і рівнем. ` +
      `Рівні: ${levelList}. Повертає список від найкоротшого. Порожній список означає, що таких тренувань у каталозі немає.`,
    inputSchema: {
      max_minutes: z
        .number({ error: 'max_minutes має бути цілим числом хвилин, наприклад 5.' })
        .int({ error: 'max_minutes має бути цілим числом хвилин.' })
        .min(1, { error: 'max_minutes має бути від 1 хвилини.' })
        .max(180, { error: 'max_minutes занадто велике: максимум 180 хвилин.' })
        .describe('Максимальна тривалість тренування в хвилинах (1–180).'),
      level: z
        .enum(LEVEL_KEYS, { error: `level має бути одним із: ${levelList}.` })
        .describe(`Рівень складності: ${levelList}.`)
    }
  },
  safe(async ({ max_minutes, level }) => {
    const found = WORKOUTS
      .filter((w) => w.level === level && w.durationMinutes <= max_minutes)
      .sort((a, b) => a.durationMinutes - b.durationMinutes)
      .map(summary);
    const sameLevel = WORKOUTS.filter((w) => w.level === level);
    const shortest = sameLevel.length ? Math.min(...sameLevel.map((w) => w.durationMinutes)) : null;
    return ok({
      query: { max_minutes, level, level_label: LEVELS[level] },
      count: found.length,
      workouts: found,
      message: found.length
        ? `Знайдено ${found.length}. Відкрити деталі: workout_details з id.`
        : `У каталозі немає тренувань рівня «${LEVELS[level]}» до ${max_minutes} хв.` +
          (shortest !== null ? ` Найкоротше цього рівня триває ${shortest} хв.` : ''),
      source: CATALOG_FILE
    });
  })
);

server.registerTool(
  'workout_details',
  {
    title: 'Деталі тренування за id',
    description:
      'Повертає опис, тривалість, рівень і послідовність вправ тренування з каталогу сайту. ' +
      'Невідомий id повертає помилку зі списком наявних id, без вигаданих даних.',
    inputSchema: {
      workout_id: z
        .string({ error: 'workout_id має бути рядком, наприклад "quick-five".' })
        .trim()
        .min(1, { error: 'workout_id не може бути порожнім.' })
        .max(64, { error: 'workout_id задовгий: максимум 64 символи.' })
        .regex(/^[a-z0-9-]+$/, { error: 'workout_id містить лише малі латинські літери, цифри і дефіс.' })
        .describe('Ідентифікатор тренування з find_workouts, наприклад "quick-five".')
    }
  },
  safe(async ({ workout_id }) => {
    // Свідомо не використовуємо getWorkoutById: на сайті він повертає перше тренування як запасне.
    const w = WORKOUTS.find((x) => x.id === workout_id);
    if (!w) {
      return fail(`Тренування з id «${workout_id}» немає в каталозі ${CATALOG_FILE}.`, {
        available_ids: WORKOUTS.map((x) => x.id),
        hint: 'Знайдіть id через find_workouts.'
      });
    }
    const totalSec = w.exercises.reduce((s, e) => s + e.durationSec, 0);
    return ok({
      id: w.id,
      title: w.title,
      description: w.description,
      duration_minutes: w.durationMinutes,
      exercises_total_seconds: totalSec,
      duration_matches_exercises: totalSec === w.durationMinutes * 60,
      level: w.level,
      level_label: w.levelLabel,
      pace: w.pace,
      format: w.format,
      chair: w.chairLabel,
      exercises: w.exercises.map((e, i) => ({
        order: i + 1,
        id: e.id,
        title: e.title,
        duration_seconds: e.durationSec,
        chair: e.chairLabel,
        how_to: e.instruction
      })),
      on_site: `${SITE_URL}#exercises → картка «${w.title}»`,
      source: CATALOG_FILE
    });
  })
);

await server.connect(new StdioServerTransport());
console.error('gym_api: MCP-сервер запущено (stdio)');
