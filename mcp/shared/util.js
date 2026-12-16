// Спільні дрібниці для трьох MCP-серверів GymAPP.
// Сервери читають лише файли з репозиторію і нічого не пишуть.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function repoPath(relative) {
  return path.join(REPO_ROOT, relative);
}

// Читає файл заново при кожному виклику, щоб інструмент завжди віддавав актуальні документи.
export function readRepoFile(relative) {
  try {
    return readFileSync(repoPath(relative), 'utf8').replace(/\r\n/g, '\n');
  } catch (err) {
    throw new SourceError(`Не вдалося прочитати ${relative}: ${err.code || err.message}`);
  }
}

export class SourceError extends Error {}

// Номер рядка (з 1), де вперше трапляється текст, для посилань на джерело.
export function lineOf(text, needle, from = 0) {
  const index = text.indexOf(needle, from);
  if (index < 0) return null;
  return text.slice(0, index).split('\n').length;
}

export function ok(data) {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    structuredContent: data
  };
}

export function fail(message, details = {}) {
  const data = { error: message, ...details };
  return {
    isError: true,
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }]
  };
}

// Обгортка: будь-яка непередбачена помилка стає зрозумілою відповіддю isError, а не падінням сервера.
export function safe(handler) {
  return async (args) => {
    try {
      return await handler(args);
    } catch (err) {
      const message = err instanceof SourceError ? err.message : `Внутрішня помилка інструмента: ${err.message}`;
      return fail(message);
    }
  };
}
