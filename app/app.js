import { WORKOUTS, DEFAULT_WORKOUT_ID, getWorkoutById, getExerciseIllustrationSvg } from './data.js';
import {
  createTimer,
  formatTimerDigits,
  formatRemainingText,
  formatDurationLabel,
  formatMinutesText,
  pluralUk
} from './timer.js';

const STORAGE_KEY = 'gymapp:v1';
const SETTINGS_KEY = 'gymapp:settings:v1';
const CLICK_GUARD_MS = 400;
const SKIP_UNDO_MS = 10000;
const ALLOWED_SCALES = ['100%', '125%', '150%'];
const SCREENS = ['home', 'exercises', 'workout', 'done', 'help', 'text', 'privacy'];

const clickLocks = new WeakMap();

function isLocked(el) {
  const now = Date.now();
  const until = el ? clickLocks.get(el) || 0 : 0;
  if (now < until) {
    return true;
  }
  if (el) {
    clickLocks.set(el, now + CLICK_GUARD_MS);
  }
  return false;
}

function loadSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { fontSize: '100%', contrast: 'normal' };
    const parsed = JSON.parse(raw);
    return {
      fontSize: ALLOWED_SCALES.includes(parsed.fontSize) ? parsed.fontSize : '100%',
      contrast: parsed.contrast === 'high' ? 'high' : 'normal'
    };
  } catch {
    return { fontSize: '100%', contrast: 'normal' };
  }
}

function saveSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function loadWorkoutState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.workoutId) return null;
    const workout = getWorkoutById(parsed.workoutId);
    const maxIndex = workout.exercises.length - 1;
    const idx = Number.isInteger(parsed.exerciseIndex)
      ? Math.max(0, Math.min(maxIndex, parsed.exerciseIndex))
      : 0;
    const defaultMs = workout.exercises[idx].durationSec * 1000;
    const remainingMs =
      typeof parsed.remainingMs === 'number' && parsed.remainingMs >= 0
        ? Math.min(defaultMs, parsed.remainingMs)
        : defaultMs;
    const completed = Array.isArray(parsed.completed)
      ? parsed.completed.filter((n) => Number.isInteger(n) && n >= 0 && n <= maxIndex)
      : [];
    return {
      workoutId: workout.id,
      exerciseIndex: idx,
      remainingMs,
      paused: Boolean(parsed.paused),
      completed: [...new Set(completed)]
    };
  } catch {
    return null;
  }
}

function persistWorkoutState(state) {
  try {
    if (!state) {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }
    const payload = {
      workoutId: state.workoutId,
      exerciseIndex: state.exerciseIndex,
      remainingMs: Math.max(0, Math.round(state.remainingMs)),
      paused: Boolean(state.paused),
      completed: state.completed
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}

function getScreenFromHash() {
  const hash = window.location.hash.replace(/^#/, '');
  return SCREENS.includes(hash) ? hash : 'home';
}

const dom = {
  headerSubtitle: document.getElementById('header-subtitle'),
  screens: Object.fromEntries(
    SCREENS.map((name) => [name, document.querySelector(`[data-screen="${name}"]`)])
  ),
  homeBandEyebrow: document.getElementById('home-band-eyebrow'),
  homeBandBadge: document.getElementById('home-band-badge'),
  homeHeading: document.getElementById('home-heading'),
  homeMeta1Label: document.getElementById('home-meta1-label'),
  homeMeta1Value: document.getElementById('home-meta1-value'),
  homeMeta2Label: document.getElementById('home-meta2-label'),
  homeMeta2Value: document.getElementById('home-meta2-value'),
  homeMetaPace: document.getElementById('home-meta-pace'),
  homeMetaFormat: document.getElementById('home-meta-format'),
  homeProgressCaption: document.getElementById('home-progress-caption'),
  homeProgressTrack: document.getElementById('home-progress-track'),
  homeProgressFill: document.getElementById('home-progress-fill'),
  homeStartBtn: document.getElementById('home-start-btn'),
  homeStartLabel: document.getElementById('home-start-label'),
  homePickBtn: document.getElementById('home-pick-btn'),
  homeExerciseList: document.getElementById('home-exercise-list'),
  filterAllBtn: document.getElementById('filter-all-btn'),
  filterChairBtn: document.getElementById('filter-chair-btn'),
  exercisesFilterResult: document.getElementById('exercises-filter-result'),
  exercisesList: document.getElementById('exercises-list'),
  workoutStepCounter: document.getElementById('workout-step-counter'),
  workoutEyebrow: document.getElementById('workout-eyebrow'),
  workoutChairBadge: document.getElementById('workout-chair-badge'),
  workoutHeading: document.getElementById('workout-heading'),
  workoutIllustration: document.getElementById('workout-illustration'),
  workoutIllustrationCaption: document.getElementById('workout-illustration-caption'),
  workoutInstruction: document.getElementById('workout-instruction'),
  pauseNotice: document.getElementById('pause-notice'),
  workoutCard: document.getElementById('workout-card'),
  timerBox: document.getElementById('timer-box'),
  timerStatus: document.getElementById('timer-status'),
  timerDigits: document.getElementById('timer-digits'),
  timerMeaning: document.getElementById('timer-meaning'),
  timerPercent: document.getElementById('timer-percent'),
  timerProgressTrack: document.getElementById('timer-progress-track'),
  timerProgressFill: document.getElementById('timer-progress-fill'),
  togglePauseBtn: document.getElementById('toggle-pause-btn'),
  togglePauseIcon: document.getElementById('toggle-pause-icon'),
  togglePauseLabel: document.getElementById('toggle-pause-label'),
  skipExerciseBtn: document.getElementById('skip-exercise-btn'),
  pauseHomeBtn: document.getElementById('pause-home-btn'),
  finishWorkoutBtn: document.getElementById('finish-workout-btn'),
  undoBanner: document.getElementById('undo-banner'),
  undoText: document.getElementById('undo-text'),
  undoSkipBtn: document.getElementById('undo-skip-btn'),
  undoSkipLabel: document.getElementById('undo-skip-label'),
  undoFinishBtn: document.getElementById('undo-finish-btn'),
  doneSummary: document.getElementById('done-summary'),
  doneExercisesStat: document.getElementById('done-exercises-stat'),
  doneTimeStat: document.getElementById('done-time-stat'),
  doneHomeBtn: document.getElementById('done-home-btn'),
  doneTrainerBtn: document.getElementById('done-trainer-btn'),
  exitDialog: document.getElementById('exit-dialog'),
  exitDialogCopy: document.getElementById('exit-dialog-copy'),
  exitCancelBtn: document.getElementById('exit-cancel-btn'),
  exitConfirmBtn: document.getElementById('exit-confirm-btn'),
  timerLive: document.getElementById('timer-live')
};

const appState = {
  settings: loadSettings(),
  workout: loadWorkoutState(),
  currentScreen: 'home',
  returnScreen: 'home',
  exerciseFilter: 'all',
  allowExitFromWorkout: false,
  wasRunningBeforeExitDialog: false,
  lastSavedSecond: null,
  lastAnnouncedMinute: null,
  skipUndo: null,
  skipIntervalId: null,
  lastCompletedSummary: null
};

const timer = createTimer({
  onTick: handleTimerTick,
  onComplete: handleExerciseComplete,
  intervalMs: 250
});

function announce(text) {
  dom.timerLive.textContent = '';
  window.requestAnimationFrame(() => {
    dom.timerLive.textContent = text;
  });
}

function applySettings() {
  // design/styles.css задає розміри в px, тому зміна font-size на <html> нічого не дає.
  // Масштабуємо весь інтерфейс через CSS zoom: текст і кнопки ростуть разом, верстка перебудовується.
  document.documentElement.dataset.textScale = appState.settings.fontSize.replace('%', '');
  const isHighContrast = appState.settings.contrast === 'high';
  document.body.classList.toggle('high-contrast', isHighContrast);
  dom.headerSubtitle.textContent = isHighContrast ? 'Підвищений контраст' : 'Домашні тренування';

  document.querySelectorAll('[data-font-scale]').forEach((btn) => {
    const active = btn.dataset.fontScale === appState.settings.fontSize;
    btn.setAttribute('aria-pressed', String(active));
    btn.classList.toggle('btn-primary', active);
    btn.classList.toggle('btn-secondary', !active);
  });

  document.querySelectorAll('[data-contrast]').forEach((btn) => {
    const active = btn.dataset.contrast === appState.settings.contrast;
    btn.setAttribute('aria-pressed', String(active));
    btn.classList.toggle('btn-primary', active);
    btn.classList.toggle('btn-secondary', !active);
  });
}

function setChairBadge(el, chairMode, label) {
  el.textContent = label;
  el.classList.remove('badge--seated', 'badge--chair-only');
  el.classList.add(chairMode === 'chair-only' ? 'badge--chair-only' : 'badge--seated');
}

function renderHome() {
  const session = appState.workout;
  const workout = getWorkoutById(session ? session.workoutId : DEFAULT_WORKOUT_ID);
  const totalExercises = workout.exercises.length;
  const completedSet = new Set(session ? session.completed : []);
  const completedCount = completedSet.size;
  const hasProgress = Boolean(session);

  dom.homeBandEyebrow.textContent = hasProgress ? 'Прогрес збережено' : 'План на сьогодні';
  setChairBadge(dom.homeBandBadge, workout.chairMode, workout.chairLabel);
  dom.homeHeading.textContent = workout.title;

  if (hasProgress) {
    const remainingSecTotal = workout.exercises.reduce((acc, ex, idx) => {
      if (completedSet.has(idx) || idx < session.exerciseIndex) return acc;
      if (idx === session.exerciseIndex) return acc + Math.ceil(session.remainingMs / 1000);
      return acc + ex.durationSec;
    }, 0);
    dom.homeMeta1Label.textContent = 'Залишилось';
    dom.homeMeta1Value.textContent = formatMinutesText(Math.max(1, Math.ceil(remainingSecTotal / 60)));
    dom.homeMeta2Label.textContent = 'Наступна';
    dom.homeMeta2Value.textContent = `Вправа ${session.exerciseIndex + 1} з ${totalExercises}`;
  } else {
    dom.homeMeta1Label.textContent = 'Тривалість';
    dom.homeMeta1Value.textContent = formatMinutesText(workout.durationMinutes);
    dom.homeMeta2Label.textContent = 'Кількість';
    dom.homeMeta2Value.textContent = `${totalExercises} вправи`;
  }

  dom.homeMetaPace.textContent = workout.pace;
  dom.homeMetaFormat.textContent = workout.format;

  const pct = Math.round((completedCount / totalExercises) * 100);
  const progressText = `Виконано ${completedCount} з ${totalExercises} вправ`;
  dom.homeProgressCaption.textContent = progressText;
  dom.homeProgressTrack.setAttribute('aria-label', `Прогрес дня: виконано ${completedCount} з ${totalExercises} вправ`);
  dom.homeProgressFill.style.width = `${pct}%`;
  dom.homeStartLabel.textContent = hasProgress ? 'Продовжити тренування' : 'Почати тренування';

  dom.homeExerciseList.innerHTML = '';
  workout.exercises.forEach((ex, index) => {
    const isDone = completedSet.has(index);
    const isCurrent = hasProgress ? index === session.exerciseIndex && !isDone : index === 0;
    const li = document.createElement('li');
    li.className = `exercise-item${isDone ? ' exercise-item--done' : ''}`;

    const statusClass = isDone ? 'badge badge--done' : isCurrent ? 'badge badge--next' : 'badge';
    const statusText = isDone ? 'Виконано' : isCurrent ? (hasProgress ? 'Наступна' : 'Перша вправа') : 'Очікує';
    const chairBadgeClass = ex.chairMode === 'chair-only' ? 'badge badge--chair-only' : 'badge badge--seated';

    li.innerHTML = `
      <span class="exercise-num">${index + 1}</span>
      <div class="exercise-body">
        <h3 class="card-title">${ex.title}</h3>
        <p class="body-copy">${ex.shortDescription}</p>
        <div class="exercise-meta-row">
          <span class="exercise-duration">${formatDurationLabel(ex.durationSec)}</span>
          <span class="${chairBadgeClass}">${ex.chairLabel}</span>
          <span class="${statusClass}">${statusText}</span>
        </div>
      </div>
    `;
    dom.homeExerciseList.appendChild(li);
  });
}

function renderExercises() {
  const showChairOnly = appState.exerciseFilter === 'chair-only';
  dom.filterAllBtn.setAttribute('aria-pressed', String(!showChairOnly));
  dom.filterAllBtn.classList.toggle('btn-primary', !showChairOnly);
  dom.filterAllBtn.classList.toggle('btn-secondary', showChairOnly);

  dom.filterChairBtn.setAttribute('aria-pressed', String(showChairOnly));
  dom.filterChairBtn.classList.toggle('btn-primary', showChairOnly);
  dom.filterChairBtn.classList.toggle('btn-secondary', !showChairOnly);

  const visibleWorkouts = showChairOnly
    ? WORKOUTS.filter((w) => w.chairMode === 'chair-only')
    : WORKOUTS;

  const count = visibleWorkouts.length;
  dom.exercisesFilterResult.textContent =
    `Знайдено ${pluralUk(count, ['комплекс', 'комплекси', 'комплексів'])}`;

  dom.exercisesList.innerHTML = '';
  visibleWorkouts.forEach((workout) => {
    const li = document.createElement('li');
    li.className = `program-card${workout.recommended ? ' program-card--recommended' : ''}`;
    const chairClass = workout.chairMode === 'chair-only' ? 'badge badge--chair-only' : 'badge badge--seated';
    const btnClass = workout.recommended ? 'btn btn-primary btn-full' : 'btn btn-secondary btn-full';
    const btnText = workout.recommended ? 'Почати тренування' : 'Обрати комплекс';

    li.innerHTML = `
      <div class="exercise-meta-row">
        ${workout.recommended ? '<span class="badge badge--recommended">Рекомендуємо сьогодні</span>' : ''}
        <span class="${chairClass}">${workout.chairLabel}</span>
      </div>
      <h2 class="section-title">${workout.title}</h2>
      <p class="body-copy">${workout.description}</p>
      <div class="program-badges">
        <span class="badge">${formatMinutesText(workout.durationMinutes)}</span>
        <span class="badge">${pluralUk(workout.exercises.length, ['вправа', 'вправи', 'вправ'])}</span>
        <span class="badge">${workout.pace} темп</span>
        <span class="badge" data-level="${workout.level}">Рівень: ${workout.levelLabel}</span>
      </div>
      <button type="button" class="${btnClass}" data-select-workout="${workout.id}">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
        <span>${btnText}</span>
      </button>
    `;
    dom.exercisesList.appendChild(li);
  });
}

function updateTimerDisplay(remainingMs, totalDurationMs, paused) {
  const digits = formatTimerDigits(remainingMs);
  const meaning = formatRemainingText(remainingMs);
  const elapsedMs = Math.max(0, totalDurationMs - remainingMs);
  const percent = totalDurationMs > 0 ? Math.min(100, Math.max(0, Math.round((elapsedMs / totalDurationMs) * 100))) : 0;

  dom.timerDigits.textContent = digits;
  dom.timerMeaning.textContent = meaning;
  dom.timerPercent.textContent = `${percent} % вправи`;
  dom.timerProgressTrack.setAttribute('aria-label', `Виконано ${percent} відсотків вправи`);
  dom.timerProgressFill.style.width = `${percent}%`;

  dom.timerBox.classList.toggle('timer-box--paused', paused);
  dom.timerStatus.classList.toggle('timer-status--paused', paused);
  dom.timerStatus.textContent = paused ? 'На паузі' : 'Триває вправа';
  dom.pauseNotice.hidden = !paused;

  dom.togglePauseBtn.classList.toggle('btn-primary', paused);
  dom.togglePauseBtn.classList.toggle('btn-accent', !paused);
  dom.togglePauseLabel.textContent = paused ? 'Продовжити' : 'Пауза';
  dom.togglePauseIcon.innerHTML = paused
    ? '<polygon points="6 4 20 12 6 20 6 4"></polygon>'
    : '<line x1="9" y1="5" x2="9" y2="19"></line><line x1="15" y1="5" x2="15" y2="19"></line>';

  dom.pauseHomeBtn.hidden = !paused;
  dom.finishWorkoutBtn.hidden = paused;
}

function renderWorkoutScreen() {
  if (!appState.workout) {
    startNewWorkout(DEFAULT_WORKOUT_ID);
    return;
  }

  const session = appState.workout;
  const workout = getWorkoutById(session.workoutId);
  const exercise = workout.exercises[session.exerciseIndex];
  const total = workout.exercises.length;
  const totalMs = exercise.durationSec * 1000;
  const isFinalSkipActive = Boolean(appState.skipUndo && appState.skipUndo.isFinalSkip);

  dom.workoutCard.hidden = isFinalSkipActive;
  dom.workoutStepCounter.textContent = `Вправа ${session.exerciseIndex + 1} з ${total}`;
  dom.workoutEyebrow.textContent = workout.shortTitle;
  setChairBadge(dom.workoutChairBadge, exercise.chairMode, exercise.chairLabel);
  dom.workoutHeading.textContent = exercise.title;
  dom.workoutIllustration.innerHTML = getExerciseIllustrationSvg(exercise.illustrationType);
  dom.workoutIllustrationCaption.textContent = exercise.illustrationCaption;
  dom.workoutInstruction.textContent = exercise.instruction;

  updateTimerDisplay(session.remainingMs, totalMs, session.paused);
}

function handleTimerTick(remainingMs) {
  if (!appState.workout) return;
  const workout = getWorkoutById(appState.workout.workoutId);
  const exercise = workout.exercises[appState.workout.exerciseIndex];
  const totalMs = exercise.durationSec * 1000;

  appState.workout.remainingMs = remainingMs;
  updateTimerDisplay(remainingMs, totalMs, appState.workout.paused);

  const wholeSeconds = Math.ceil(remainingMs / 1000);
  if (appState.lastSavedSecond !== wholeSeconds) {
    appState.lastSavedSecond = wholeSeconds;
    persistWorkoutState(appState.workout);
  }

  // Announce remaining time via aria-live once per minute (never every second)
  const currentMinute = Math.floor(wholeSeconds / 60);
  if (
    appState.workout &&
    !appState.workout.paused &&
    wholeSeconds > 0 &&
    wholeSeconds % 60 === 0 &&
    appState.lastAnnouncedMinute !== currentMinute
  ) {
    appState.lastAnnouncedMinute = currentMinute;
    announce(currentMinute === 1 ? 'Залишилась 1 хвилина' : `Залишилось ${currentMinute} хв`);
  }
}

function clearSkipUndo() {
  if (appState.skipIntervalId !== null) {
    window.clearInterval(appState.skipIntervalId);
    appState.skipIntervalId = null;
  }
  appState.skipUndo = null;
  dom.undoBanner.hidden = true;
  dom.undoFinishBtn.hidden = true;
  dom.workoutCard.hidden = false;
}

function updateUndoBanner() {
  if (!appState.skipUndo) return;
  const leftMs = Math.max(0, appState.skipUndo.expiresAt - Date.now());
  const leftSec = Math.ceil(leftMs / 1000);

  if (leftMs <= 0) {
    const wasFinalSkip = appState.skipUndo.isFinalSkip;
    clearSkipUndo();
    if (wasFinalSkip) {
      completeWorkout();
    }
    return;
  }

  dom.undoBanner.hidden = false;
  dom.undoText.textContent = `Ви пропустили «${appState.skipUndo.exerciseTitle}». Можете повернути її назад упродовж ${leftSec} с.`;
  dom.undoSkipLabel.textContent = `Скасувати (${leftSec} с)`;
  dom.undoFinishBtn.hidden = !appState.skipUndo.isFinalSkip;
}

function handleExerciseComplete() {
  if (!appState.workout) return;
  clearSkipUndo();
  const session = appState.workout;
  const workout = getWorkoutById(session.workoutId);

  if (!session.completed.includes(session.exerciseIndex)) {
    session.completed.push(session.exerciseIndex);
  }

  const nextIndex = session.exerciseIndex + 1;
  if (nextIndex >= workout.exercises.length) {
    completeWorkout();
    return;
  }

  session.exerciseIndex = nextIndex;
  session.remainingMs = workout.exercises[nextIndex].durationSec * 1000;
  session.paused = false;
  appState.lastAnnouncedMinute = null;
  persistWorkoutState(session);
  renderWorkoutScreen();
  timer.start(session.remainingMs);
  announce(`Наступна вправа: ${workout.exercises[nextIndex].title}. ${formatRemainingText(session.remainingMs)}`);
}

function completeWorkout() {
  timer.stop();
  clearSkipUndo();

  const session = appState.workout;
  const workout = getWorkoutById(session ? session.workoutId : DEFAULT_WORKOUT_ID);
  const completedCount = session ? session.completed.length : workout.exercises.length;
  const totalCount = workout.exercises.length;

  appState.lastCompletedSummary = {
    workoutTitle: workout.title,
    completedCount,
    totalCount,
    durationMinutes: workout.durationMinutes
  };

  appState.workout = null;
  persistWorkoutState(null);
  renderDone();
  navigateTo('done');
}

function renderDone() {
  const summary = appState.lastCompletedSummary || {
    workoutTitle: getWorkoutById(DEFAULT_WORKOUT_ID).title,
    completedCount: 4,
    totalCount: 4,
    durationMinutes: 8
  };

  dom.doneSummary.textContent = `Чудова робота! Ви спокійно завершили комплекс «${summary.workoutTitle}». Сьогоднішній результат збережено.`;
  dom.doneExercisesStat.textContent = `${summary.completedCount} з ${summary.totalCount} вправ`;
  dom.doneTimeStat.textContent = formatMinutesText(summary.durationMinutes);
}

function startNewWorkout(workoutId) {
  const workout = getWorkoutById(workoutId);
  clearSkipUndo();
  appState.workout = {
    workoutId: workout.id,
    exerciseIndex: 0,
    remainingMs: workout.exercises[0].durationSec * 1000,
    paused: false,
    completed: []
  };
  appState.lastAnnouncedMinute = null;
  appState.lastSavedSecond = null;
  persistWorkoutState(appState.workout);
  renderWorkoutScreen();
  navigateTo('workout');
  timer.start(appState.workout.remainingMs);
  announce(`Почато вправу: ${workout.exercises[0].title}. ${formatRemainingText(appState.workout.remainingMs)}`);
}

function resumeSavedWorkout() {
  if (!appState.workout) {
    startNewWorkout(DEFAULT_WORKOUT_ID);
    return;
  }
  clearSkipUndo();
  appState.workout.paused = false;
  appState.lastAnnouncedMinute = null;
  persistWorkoutState(appState.workout);
  renderWorkoutScreen();
  navigateTo('workout');
  timer.start(appState.workout.remainingMs);
  const workout = getWorkoutById(appState.workout.workoutId);
  const exercise = workout.exercises[appState.workout.exerciseIndex];
  announce(`Тренування продовжено: ${exercise.title}. ${formatRemainingText(appState.workout.remainingMs)}`);
}

function pauseWorkout(silent = false) {
  if (!appState.workout || appState.workout.paused) return;
  const remaining = timer.pause();
  appState.workout.remainingMs = remaining;
  appState.workout.paused = true;
  persistWorkoutState(appState.workout);
  renderWorkoutScreen();
  if (!silent) {
    announce(`Тренування на паузі. Час збережено. ${formatRemainingText(remaining)}`);
  }
}

function togglePause() {
  if (!appState.workout) return;
  if (appState.workout.paused) {
    appState.workout.paused = false;
    appState.lastAnnouncedMinute = null;
    persistWorkoutState(appState.workout);
    renderWorkoutScreen();
    timer.start(appState.workout.remainingMs);
    announce(`Тренування продовжено. ${formatRemainingText(appState.workout.remainingMs)}`);
  } else {
    pauseWorkout(false);
  }
}

function skipCurrentExercise() {
  if (!appState.workout) return;
  const session = appState.workout;
  const workout = getWorkoutById(session.workoutId);
  const currentIdx = session.exerciseIndex;
  const currentExercise = workout.exercises[currentIdx];
  const currentRemaining = timer.isRunning() ? timer.pause() : session.remainingMs;

  clearSkipUndo();

  const isLast = currentIdx >= workout.exercises.length - 1;
  appState.skipUndo = {
    previousIndex: currentIdx,
    previousRemainingMs: currentRemaining,
    previousPaused: session.paused,
    previousCompleted: [...session.completed],
    exerciseTitle: currentExercise.title,
    expiresAt: Date.now() + SKIP_UNDO_MS,
    isFinalSkip: isLast
  };

  if (isLast) {
    session.remainingMs = currentRemaining;
    session.paused = true;
    persistWorkoutState(session);
    renderWorkoutScreen();
  } else {
    session.exerciseIndex = currentIdx + 1;
    session.remainingMs = workout.exercises[session.exerciseIndex].durationSec * 1000;
    session.paused = false;
    appState.lastAnnouncedMinute = null;
    persistWorkoutState(session);
    renderWorkoutScreen();
    timer.start(session.remainingMs);
  }

  updateUndoBanner();
  appState.skipIntervalId = window.setInterval(updateUndoBanner, 250);
  announce(`Вправу «${currentExercise.title}» пропущено. Є 10 секунд, щоб скасувати.`);
}

function undoSkipExercise() {
  if (!appState.skipUndo || !appState.workout) return;
  const snapshot = appState.skipUndo;
  clearSkipUndo();
  timer.stop();

  appState.workout.exerciseIndex = snapshot.previousIndex;
  appState.workout.remainingMs = snapshot.previousRemainingMs;
  appState.workout.paused = false;
  appState.workout.completed = [...snapshot.previousCompleted];
  appState.lastAnnouncedMinute = null;
  persistWorkoutState(appState.workout);

  renderWorkoutScreen();
  timer.start(appState.workout.remainingMs);
  announce(`Повернуто вправу «${snapshot.exerciseTitle}». ${formatRemainingText(appState.workout.remainingMs)}`);
}

function openExitDialog() {
  if (dom.exitDialog.open) return;
  appState.wasRunningBeforeExitDialog = Boolean(appState.workout && timer.isRunning());
  if (appState.wasRunningBeforeExitDialog) {
    pauseWorkout(true);
  }

  const session = appState.workout;
  if (session) {
    const workout = getWorkoutById(session.workoutId);
    const total = workout.exercises.length;
    const done = session.completed.length;
    dom.exitDialogCopy.textContent =
      done > 0
        ? `Прогрес збережено: ви вже виконали ${done} з ${total} вправ. На головній сторінці з'явиться кнопка «Продовжити тренування».`
        : `Прогрес збережено. На головній сторінці з'явиться кнопка «Продовжити тренування».`;
  }

  dom.exitDialog.showModal();
  dom.exitCancelBtn.focus();
}

function closeExitDialogAndContinue() {
  if (dom.exitDialog.open) {
    dom.exitDialog.close();
  }
  if (appState.wasRunningBeforeExitDialog && appState.workout) {
    appState.wasRunningBeforeExitDialog = false;
    appState.workout.paused = false;
    persistWorkoutState(appState.workout);
    renderWorkoutScreen();
    timer.start(appState.workout.remainingMs);
  }
  dom.workoutHeading.focus();
}

function confirmExitToHome() {
  clearSkipUndo();
  if (appState.workout) {
    if (timer.isRunning()) {
      appState.workout.remainingMs = timer.pause();
    }
    appState.workout.paused = true;
    persistWorkoutState(appState.workout);
  }
  if (dom.exitDialog.open) {
    dom.exitDialog.close();
  }
  appState.allowExitFromWorkout = true;
  navigateTo('home');
}

function showScreen(screenName) {
  if (!SCREENS.includes(screenName)) {
    screenName = 'home';
  }
  appState.currentScreen = screenName;

  SCREENS.forEach((name) => {
    dom.screens[name].hidden = name !== screenName;
  });

  if (screenName === 'home') {
    renderHome();
  } else if (screenName === 'exercises') {
    renderExercises();
  } else if (screenName === 'workout') {
    if (!appState.workout) {
      appState.workout = {
        workoutId: DEFAULT_WORKOUT_ID,
        exerciseIndex: 0,
        remainingMs: getWorkoutById(DEFAULT_WORKOUT_ID).exercises[0].durationSec * 1000,
        paused: true,
        completed: []
      };
      persistWorkoutState(appState.workout);
    }
    renderWorkoutScreen();
  } else if (screenName === 'done') {
    renderDone();
  }

  const activeSection = dom.screens[screenName];
  const heading = activeSection.querySelector('h1');
  if (heading) {
    window.requestAnimationFrame(() => {
      const enlarged = appState.settings.fontSize !== '100%';
      if (screenName === 'workout' && enlarged) {
        // З більшим текстом екран не вміщує все: показуємо назву вправи, таймер і «Пауза»
        // «Пауза» внизу екрана, таймер і назва вправи над нею
        heading.focus({ preventScroll: true });
        dom.togglePauseBtn.scrollIntoView({ block: 'end' });
        // шрифт може довантажитися пізніше й зсунути кнопку — повторюємо після завантаження
        document.fonts.ready.then(() => {
          if (appState.currentScreen === 'workout') dom.togglePauseBtn.scrollIntoView({ block: 'end' });
        });
      } else {
        heading.focus();
      }
    });
  }
}

function navigateTo(screenName) {
  const targetHash = `#${screenName}`;
  if (window.location.hash !== targetHash) {
    window.location.hash = targetHash;
  } else {
    showScreen(screenName);
  }
}

function openUtilityScreen(targetScreen) {
  if (appState.currentScreen !== 'help' && appState.currentScreen !== 'text' && appState.currentScreen !== 'privacy') {
    appState.returnScreen = appState.currentScreen;
  }
  if (appState.currentScreen === 'workout' && appState.workout && timer.isRunning()) {
    pauseWorkout(true);
  }
  appState.allowExitFromWorkout = true;
  navigateTo(targetScreen);
}

function handleHashChange() {
  const nextScreen = getScreenFromHash();

  if (
    appState.currentScreen === 'workout' &&
    nextScreen !== 'workout' &&
    appState.workout &&
    !appState.allowExitFromWorkout
  ) {
    // Browser Back pressed during active workout -> keep on #workout and open single exit dialog (#19)
    window.history.pushState(null, '', '#workout');
    openExitDialog();
    return;
  }

  appState.allowExitFromWorkout = false;
  showScreen(nextScreen);
}

// Event listeners
dom.homeStartBtn.addEventListener('click', (e) => {
  if (isLocked(e.currentTarget)) return;
  if (appState.workout) {
    resumeSavedWorkout();
  } else {
    startNewWorkout(DEFAULT_WORKOUT_ID);
  }
});

dom.homePickBtn.addEventListener('click', (e) => {
  if (isLocked(e.currentTarget)) return;
  navigateTo('exercises');
});

dom.exercisesList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-select-workout]');
  if (!btn || isLocked(btn)) return;
  startNewWorkout(btn.dataset.selectWorkout);
});

document.querySelectorAll('[data-filter]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    if (isLocked(e.currentTarget)) return;
    appState.exerciseFilter = btn.dataset.filter;
    renderExercises();
  });
});

dom.togglePauseBtn.addEventListener('click', (e) => {
  if (isLocked(e.currentTarget)) return;
  togglePause();
});

dom.skipExerciseBtn.addEventListener('click', (e) => {
  if (isLocked(e.currentTarget)) return;
  skipCurrentExercise();
});

dom.undoSkipBtn.addEventListener('click', (e) => {
  if (isLocked(e.currentTarget)) return;
  undoSkipExercise();
});

dom.undoFinishBtn.addEventListener('click', (e) => {
  if (isLocked(e.currentTarget)) return;
  completeWorkout();
});

document.querySelectorAll('[data-action="request-exit"]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    if (isLocked(e.currentTarget)) return;
    openExitDialog();
  });
});

dom.exitCancelBtn.addEventListener('click', (e) => {
  if (isLocked(e.currentTarget)) return;
  closeExitDialogAndContinue();
});

dom.exitConfirmBtn.addEventListener('click', (e) => {
  if (isLocked(e.currentTarget)) return;
  confirmExitToHome();
});

dom.exitDialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  closeExitDialogAndContinue();
});

dom.doneHomeBtn.addEventListener('click', (e) => {
  if (isLocked(e.currentTarget)) return;
  navigateTo('home');
});

dom.doneTrainerBtn.addEventListener('click', (e) => {
  if (isLocked(e.currentTarget)) return;
  openUtilityScreen('help');
  const trainerCard = document.getElementById('trainer-contact');
  if (trainerCard) {
    trainerCard.scrollIntoView({ behavior: 'auto' });
  }
});

document.querySelectorAll('[data-nav]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    if (isLocked(e.currentTarget)) return;
    openUtilityScreen(btn.dataset.nav);
  });
});

document.querySelectorAll('[data-action="go-home"]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    if (isLocked(e.currentTarget)) return;
    navigateTo('home');
  });
});

document.querySelectorAll('[data-action="go-back"]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    if (isLocked(e.currentTarget)) return;
    const target = SCREENS.includes(appState.returnScreen) ? appState.returnScreen : 'home';
    navigateTo(target);
  });
});

document.querySelectorAll('[data-font-scale]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    if (isLocked(e.currentTarget)) return;
    appState.settings.fontSize = btn.dataset.fontScale;
    saveSettings(appState.settings);
    applySettings();
  });
});

document.querySelectorAll('[data-contrast]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    if (isLocked(e.currentTarget)) return;
    appState.settings.contrast = btn.dataset.contrast;
    saveSettings(appState.settings);
    applySettings();
  });
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    timer.sync();
  } else if (appState.workout && timer.isRunning()) {
    appState.workout.remainingMs = timer.getRemainingMs();
    persistWorkoutState(appState.workout);
  }
});

window.addEventListener('pagehide', () => {
  if (appState.workout) {
    if (timer.isRunning()) {
      appState.workout.remainingMs = timer.getRemainingMs();
    }
    persistWorkoutState(appState.workout);
  }
});

window.addEventListener('hashchange', handleHashChange);

// Initial boot
applySettings();
if (!window.location.hash) {
  window.history.replaceState(null, '', '#home');
}
const initialScreen = getScreenFromHash();
if (initialScreen === 'workout' && appState.workout) {
  // After page reload directly on #workout, pause safely so user does not lose time
  appState.workout.paused = true;
  persistWorkoutState(appState.workout);
}
showScreen(initialScreen);
