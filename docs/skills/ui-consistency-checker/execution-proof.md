# Доказ виконання Skill `ui-consistency-checker`

Документ оформлено за вимогами розділу 04 «Домашнього завдання № 2».

## 1. Метадані Skill

- **Назва Skill:** `ui-consistency-checker`
- **Автор:** Ніка (`@Nika000000`), UI/UX Designer
- **Шлях до інструкції Skill:** [.claude/skills/ui-consistency-checker/SKILL.md](../../../.claude/skills/ui-consistency-checker/SKILL.md)
- **Шлях до скрипта перевірки:** [.claude/skills/ui-consistency-checker/scripts/check_ui_consistency.py](../../../.claude/skills/ui-consistency-checker/scripts/check_ui_consistency.py)
- **Отриманий звіт:** [UI_Consistency_Report.md](UI_Consistency_Report.md)

## 2. Промпт запуску

```text
Запусти персональний Skill ui-consistency-checker на папці design/ репозиторію GymAPP:
1. Перевір узгодженість токенів кольору, контрастність WCAG 2.1, типографіку (>=17px у мобільних екранах), геометрію (радіус 10px, обводки 2px), розміри кнопок (>=56x56px), підписи до SVG-іконок та відсутність заборонених ШІ-шаблонів.
2. Зафіксуй усі реальні знахідки першого проходу, виправ дрейф токенів у design/, зніми скріншоти перевірки у браузері та виконай повторну перевірку.
3. Збережи звіт UI_Consistency_Report.md і докази виконання в репозиторії.
```

## 3. Фактично використані інструменти

- `py` (Python 3.12.0) для запуску `.claude/skills/ui-consistency-checker/scripts/check_ui_consistency.py`
- Вбудований HTTP-сервер (`http.server`) та headless Google Chrome (`--headless=new --dump-dom --screenshot`) для обчислених стилів і скріншотів
- PowerShell `.NET System.Drawing.Bitmap` для кадрування скріншотів точно за розмірами `375x667`, `375x860`, `1280x900`
- `git` (гілка `skill/ui-consistency-checker`) для збереження змін і фіксації історії

## 4. Журнал запуску: до і після виправлення

### Перший запуск (Pass 1, до виправлень)

Команда:

```powershell
py ".claude\skills\ui-consistency-checker\scripts\check_ui_consistency.py" design --screenshots "docs\skills\ui-consistency-checker\screenshots"
```

Фактичний результат (`EXIT_CODE=1`, `findings_count: 6`):
- Виявлено 4 інлайн-стилі кольорів у зразках палітри в `design/index.html` (рядки 163, 171, 179, 187).
- Виявлено 1 інлайн-стиль `style="font-size: 22px;"` у `design/screen-accessibility.html` (рядок 86).
- Зафіксовано 1 помилкове спрацювання парсера на hex `#CFC6B4` усередині CSS-коментаря в `design/styles.css` (рядок 696).

### Виправлення після першого запуску

1. У `design/styles.css` додано токен-класи `.swatch-sample--page`, `.swatch-sample--card`, `.swatch-sample--green`, `.swatch-sample--terracotta` та `.preview-large-text`.
2. У `design/index.html` і `design/screen-accessibility.html` прибрано жорсткі інлайн-стилі на користь CSS-класів дизайн-системи.
3. У `check_ui_consistency.py` виправлено парсер CSS (додано очищення коментарів `/* ... */` перед перевіркою сирих hex-літералів) та додано точне iframe-кадрування скріншотів на ширині `375px`.

### Повторний запуск (Pass 2, після виправлень)

Фактичний результат (`EXIT_CODE=0`, `findings_count: 0`):
- Перевірено файлів: 11 (`index.html`, `screen-1-home.html` .. `screen-8-help.html`, `screen-accessibility.html`, `styles.css`).
- Порушення токенів, заборон та геометрії: `0`.
- Усі 10 HTML-сторінок у headless Chrome мають `overflow: 0`, `minFontPx: 17`, `smallBtns: []`, `badBtnRadii: []`.
- Головна кнопка в `screen-1-home.html` завершується на `574` px (поміщається у `375x667` без прокручування).

### Скріншоти результату

- [01-audit-home-375.png](screenshots/01-audit-home-375.png)
- [02-audit-workout-375.png](screenshots/02-audit-workout-375.png)
- [03-audit-index-1280.png](screenshots/03-audit-index-1280.png)

## 5. Висновок автора

1. **Яку проблему вирішено:** автоматизовано перевірку відповідності макетів GymAPP затвердженій дизайн-системі (`#11`) та правилам доступності 60+, прибрано інлайн-стилі, які обходили CSS-токени, і перевірено реальні піксельні розміри в браузері.
2. **Як перевірено результат:** запуском Python-скрипта до і після виправлень (`findings_count` знизився з `6` до `0`), обчисленням 13 пар контрастності WCAG 2.1, DOM-замірами в headless Chrome на `375x667` та візуальним переглядом трьох скріншотів.
3. **Що було виправлено після першого запуску:** усунуто 5 інлайн-стилів у `design/index.html` і `design/screen-accessibility.html`, а також уточнено CSS-парсер та логіку мобільних скріншотів у самому скрипті Skill.

## 6. Перевірка готового сайту `app/` через MCP `gym_design` (до Зустрічі 3)

- **Встановлення та автотест (`mcp/`):** `npm.cmd install` (95 пакетів, 0 вразливостей) та `npm.cmd test` (`22 з 22 викликів пройдено`).
- **Промпт і задача:** отримати токени головної кнопки через `gym_design.get_button_tokens()`, перевірити граничні приклади `20/20/20` та `343/64/20`, виміряти кнопку «Почати тренування» на `app/index.html` при `375x667` і перевірити її через `gym_design.check_action_button()`.
- **Фактичні результати викликів (через `@modelcontextprotocol/sdk` по `stdio`):**
  1. `gym_design.get_button_tokens()`: фон `#1D5A38` (`--accent-green`), текст `#F7F4EE` (`--text-on-accent`), натискання `#144228`, контраст `7.44:1` (`AAA`), мін. `56x56 px`, повна висота `64 px`, радіус `10 px`, шрифт `20 px` (примітка сервера про `.btn--compact`: `17 px` менше `18 px` у компактних кнопках шапки й фільтрів).
  2. `gym_design.check_action_button(20, 20, 20)`: `passed: false`, «Кнопка не відповідає правилам: 4 порушень».
  3. `gym_design.check_action_button(343, 64, 20)`: `passed: true`, «Кнопка відповідає правилам команди для головної дії».
  4. Замір живої кнопки «Почати тренування» на `app/index.html` при `375x667`: `300x64 px`, шрифт `20 px`, радіус `10 px`, низ на `613 px` (`<= 667 px`, `overflow: 0 px`); виклик `check_action_button(300, 64, 20)` повернув `passed: true` (0 порушень).
- **Скріншот результату:** [04-mcp-gym-design-app-375.png](screenshots/04-mcp-gym-design-app-375.png)
