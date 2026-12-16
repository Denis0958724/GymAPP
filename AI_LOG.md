# Журнал використання ШІ та персональних Skills (`AI_LOG.md`)

Файл містить докази створення й реального запуску персональних Skills учасників команди GymAPP до третьої зустрічі.

## Записи учасників

### 1. Ніка (`@Nika000000`), UI/UX Designer

- **Персональний Skill:** [ui-consistency-checker](.claude/skills/ui-consistency-checker/SKILL.md)
- **Скрипт перевірки:** [check_ui_consistency.py](.claude/skills/ui-consistency-checker/scripts/check_ui_consistency.py)
- **MCP-сервер:** [`gym_design`](mcp/gym_design/server.js): `get_button_tokens()`, `check_action_button(width, height, font_size)`. Читає `design/styles.css` і `docs/design-prompt.md`. Тест: [mcp/reports/gym_design.md](mcp/reports/gym_design.md), 7 з 7 викликів. Скіл доповнено кроком 7 «Перевірка головної дії через MCP».
- **Докази виконання та звіт:**
  - [UI_Consistency_Report.md](docs/skills/ui-consistency-checker/UI_Consistency_Report.md)
  - [execution-proof.md](docs/skills/ui-consistency-checker/execution-proof.md)
  - [Скріншоти аудиту](docs/skills/ui-consistency-checker/screenshots)
- **Фактично використані інструменти:** Python 3.12 (`check_ui_consistency.py`), локальний HTTP-сервер, Google Chrome headless (`--dump-dom`, `--screenshot`), PowerShell `.NET System.Drawing.Bitmap`, `git`.
- **Короткий висновок:**
  - **Яку проблему вирішено:** виявлено та усунено розходження між HTML-макетами й CSS-токенами дизайн-системи (`#11`), а також підтверджено контрастність WCAG 2.1 (від 6.17:1 до 17.32:1), розміри кнопок >= 56x56px, шрифти >= 17px та видимість головної кнопки на 375x667.
  - **Що виправлено після першого запуску:** після першого прогону (`findings_count: 6`) замінено 5 інлайн-стилів у `design/index.html` і `design/screen-accessibility.html` на CSS-класи дизайн-системи, а також доопрацьовано очищення коментарів у CSS-парсері та iframe-кадрування скріншотів 375px. Повторний запуск завершився з `findings_count: 0`.
  - **Обмеження:** не тестувалося на фізичних телефонах з TalkBack / VoiceOver та без доступу до Google Fonts.

---

### 2. Денис (`@Denis0958724`), Product Manager / UX Researcher

- **Персональний Skill:** [ux-clarity-inspector](.claude/skills/ux-clarity-inspector/SKILL.md)
- **Звіт:** [UX_Clarity_Report.md](docs/ux-audit/report/UX_Clarity_Report.md)
- **MCP-сервер:** [`gym_product`](mcp/gym_product/server.js): `get_senior_requirements()`, `get_workout_flow(goal)`. Читає `docs/proekt-komanda-doslidzhennia.md` і `docs/vymohy/stsenarii-zapusku.md`.
- **Тест сервера:** [mcp/reports/gym_product.md](mcp/reports/gym_product.md), 7 з 7 викликів.
- **Скіл оновлено:** розділ «MCP gym_product»: вимоги й ліміти дій беруться з сервера, а не з пам'яті.
- *Примітка:* деталі ручного запуску Skill і висновок автор дописує перед захистом.

---

### 3. Nerty677 (`@Nerty677`), Frontend Developer

- **Персональний Skill:** [workout-catalog-checker](.claude/skills/workout-catalog-checker/SKILL.md)
- **MCP-сервер:** [`gym_api`](mcp/gym_api/server.js): `find_workouts(max_minutes, level)`, `workout_details(workout_id)`. Імпортує той самий `app/data.js`, що й сайт.
- **Тест сервера:** [mcp/reports/gym_api.md](mcp/reports/gym_api.md), 8 з 8 викликів.
- **Запуск Skill з MCP:** [execution-proof.md](docs/skills/workout-catalog-checker/execution-proof.md), звіт [Catalog_Check_Report.md](docs/skills/workout-catalog-checker/Catalog_Check_Report.md), [скріншоти](docs/skills/workout-catalog-checker/screenshots). Запуск виконав Claude за дорученням команди (у Nerty677 закінчився ліміт); Nerty677 переглядає результат і сам показує сервер на захисті.
- **Фактично використані інструменти:** MCP `gym_api` (12 викликів у скрипті + 2 у агента), Playwright (Chromium, 375×667), Claude Code у режимі `claude -p`, Node.js.
- **Короткий висновок:**
  - **Що перевірено:** усі 4 тренування каталогу через `gym_api` і на сайті: назва, тривалість, кількість вправ, рівень, «Вправа 1 з N», перша вправа, таймер, фільтр «Лише на стільці». Результат 30 з 30 збігів, у даних 0 знахідок.
  - **Що виправлено:** на картках був жорстко заданий відмінок («вправ» лише для 5, «комплекси» для будь-якої кількості), тож нове тренування з 1 або 6 вправами показало б «6 вправи». Додано `pluralUk` в `app/timer.js`. Після виправлення: сайт 32 з 32, MCP 22 з 22, каталог 30 з 30.
  - **Обмеження:** не перевірялося на реальних телефонах і з екранними читачами.

---

### Спільне: три MCP-сервери разом

- **Підключення:** [`.mcp.json`](.mcp.json), інструкція [mcp/README.md](mcp/README.md).
- **Агент виконав задачу через три сервери:** [mcp/reports/agent/zapusk-agenta.md](mcp/reports/agent/zapusk-agenta.md), 6 викликів, без вигаданих даних.
- **Порівняння із сайтом:** [mcp/reports/spilnyi-stsenarii.md](mcp/reports/spilnyi-stsenarii.md), 16 з 16 збігів.
