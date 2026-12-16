/**
 * Time-based countdown utilities and timer controller.
 * Calculates remaining time from Date.now() against endsAt so timer does not drift
 * when the browser throttles or tabs go to background.
 */

export function formatTimerDigits(remainingMs) {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatRemainingText(remainingMs) {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes > 0 && seconds > 0) {
    return `Залишилось ${minutes} хв ${seconds} с`;
  }
  if (minutes > 0) {
    return `Залишилось ${minutes} хв`;
  }
  return `Залишилось ${seconds} с`;
}

export function formatDurationLabel(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins > 0 && secs > 0) {
    return `${mins} хв ${secs} с`;
  }
  if (mins > 0) {
    if (mins === 1) return '1 хвилина';
    if (mins >= 2 && mins <= 4) return `${mins} хвилини`;
    return `${mins} хвилин`;
  }
  return `${secs} с`;
}

// Українська множина: pluralUk(5, ['вправа', 'вправи', 'вправ']) → '5 вправ'.
export function pluralUk(n, [one, few, many]) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} ${one}`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} ${few}`;
  return `${n} ${many}`;
}

export function formatMinutesText(minutes) {
  const n = Math.max(1, Math.round(minutes));
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} хвилина`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} хвилини`;
  return `${n} хвилин`;
}

export function createTimer({ onTick, onComplete, intervalMs = 250 }) {
  let endsAt = null;
  let intervalId = null;
  let remainingMs = 0;
  let running = false;

  function clearTicker() {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  }

  function sync() {
    if (!running || endsAt === null) {
      return;
    }
    const nextRemaining = Math.max(0, endsAt - Date.now());
    remainingMs = nextRemaining;

    if (nextRemaining <= 0) {
      running = false;
      endsAt = null;
      clearTicker();
      onTick(0);
      onComplete();
      return;
    }

    onTick(nextRemaining);
  }

  function start(ms) {
    clearTicker();
    remainingMs = Math.max(0, ms);
    if (remainingMs === 0) {
      running = false;
      endsAt = null;
      onTick(0);
      onComplete();
      return;
    }
    endsAt = Date.now() + remainingMs;
    running = true;
    onTick(remainingMs);
    intervalId = window.setInterval(sync, intervalMs);
  }

  function pause() {
    if (!running || endsAt === null) {
      return remainingMs;
    }
    remainingMs = Math.max(0, endsAt - Date.now());
    running = false;
    endsAt = null;
    clearTicker();
    onTick(remainingMs);
    return remainingMs;
  }

  function stop() {
    clearTicker();
    running = false;
    endsAt = null;
    remainingMs = 0;
  }

  return {
    start,
    pause,
    stop,
    sync,
    getRemainingMs: () => (running && endsAt !== null ? Math.max(0, endsAt - Date.now()) : remainingMs),
    isRunning: () => running
  };
}
