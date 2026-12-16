# Журнал використання ШІ та персональних Skills (`AI_LOG.md`)

Файл містить докази створення й реального запуску персональних Skills учасників команди GymAPP до третьої зустрічі.

## Записи учасників

### 1. Ніка (`@Nika000000`), UI/UX Designer

- **Персональний Skill:** [ui-consistency-checker](.claude/skills/ui-consistency-checker/SKILL.md)
- **Скрипт перевірки:** [check_ui_consistency.py](.claude/skills/ui-consistency-checker/scripts/check_ui_consistency.py)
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
- *Примітка:* цей блок заповнює автор Skill перед захистом із деталями запуску та висновком.

---

### 3. Nerty677 (`@Nerty677`), Frontend Developer

- **Персональний Skill:** буде додано в окремому PR (очікується на захист).
