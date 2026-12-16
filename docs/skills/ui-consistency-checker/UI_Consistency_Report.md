# UI Consistency Report, GymAPP (`design/`)

- **Skill:** `ui-consistency-checker` ([SKILL.md](../../../.claude/skills/ui-consistency-checker/SKILL.md))
- **Автор перевірки:** Ніка (`@Nika000000`), UI/UX Designer
- **Дата перевірки:** 16 грудня 2026
- **Сфера перевірки:** усі 11 файлів у папці `design/` (`index.html`, `screen-1-home.html`, `screen-2-home-progress.html`, `screen-3-exercises.html`, `screen-4-workout.html`, `screen-5-pause.html`, `screen-6-exit-confirm.html`, `screen-7-complete.html`, `screen-8-help.html`, `screen-accessibility.html`, `styles.css`).

## 1. Таблиця контрастності токенів (WCAG 2.1)

Усі значення обчислено програмно скриптом `check_ui_consistency.py` за формулою відносної яскравості WCAG 2.1.

| Пара елементів | Передній план | Фон | Контраст | Рівень |
|---|---|---|---|---|
| Основний текст на фоні екрана | `#1B1A17` | `#F7F4EE` | 15.85:1 | AAA |
| Основний текст на картці | `#1B1A17` | `#FBF9F4` | 16.54:1 | AAA |
| Другорядний текст на фоні екрана | `#48453E` | `#F7F4EE` | 8.71:1 | AAA |
| Другорядний текст на картці | `#48453E` | `#FBF9F4` | 9.09:1 | AAA |
| Другорядний текст на блоках | `#48453E` | `#EFEAE0` | 7.97:1 | AAA |
| Текст на зеленій кнопці | `#F7F4EE` | `#1D5A38` | 7.44:1 | AAA |
| Текст на теракотовій кнопці | `#F7F4EE` | `#9C3D20` | 6.17:1 | AA |
| Зелений бейдж на світло-зеленому фоні | `#1D5A38` | `#E5EFE8` | 6.94:1 | AA |
| Теракотовий бейдж «Лише на стільці» | `#7A2E17` | `#F6E6DF` | 7.76:1 | AAA |
| Заповнення скелетона на картці (нетекстовий) | `#CFC6B4` | `#FBF9F4` | 1.61:1 | PASS + обводка 2px |
| Підвищений контраст: основний текст | `#11100E` | `#F7F4EE` | 17.32:1 | AAA |
| Підвищений контраст: другорядний текст | `#22201C` | `#F7F4EE` | 14.81:1 | AAA |
| Підвищений контраст: текст на зеленому | `#F7F4EE` | `#124026` | 10.7:1 | AAA |

## 2. Знахідки першого проходу (Pass 1) і виправлення

Під час першого запуску `check_ui_consistency.py` знайдено 6 зауважень рівня P2 (`findings_count: 6`):

| ID | Тип | Файл і рядок | Що виявлено | Як виправлено |
|---|---|---|---|---|
| UIC-01 | `token-drift` | `design/index.html:163` | Інлайн-стиль `style="background-color: #F7F4EE; color: #1B1A17;"` у зразку палітри | Замінено на токен-клас `.swatch-sample--page` у `styles.css` |
| UIC-02 | `token-drift` | `design/index.html:171` | Інлайн-стиль `style="background-color: #FBF9F4; color: #48453E;"` у зразку палітри | Замінено на токен-клас `.swatch-sample--card` у `styles.css` |
| UIC-03 | `token-drift` | `design/index.html:179` | Інлайн-стиль `style="background-color: #1D5A38; color: #F7F4EE;"` у зразку палітри | Замінено на токен-клас `.swatch-sample--green` у `styles.css` |
| UIC-04 | `token-drift` | `design/index.html:187` | Інлайн-стиль `style="background-color: #9C3D20; color: #F7F4EE;"` у зразку палітри | Замінено на токен-клас `.swatch-sample--terracotta` у `styles.css` |
| UIC-05 | `token-drift` | `design/screen-accessibility.html:86` | Інлайн-стиль `style="font-size: 22px;"` у прикладі збільшеного тексту | Замінено на клас `.preview-large-text` у `styles.css` |
| UIC-06 | `false-positive` у скрипті | `design/styles.css:696` | Скрипт помилково порахував hex `#CFC6B4` усередині CSS-коментаря | У `check_ui_consistency.py` додано очищення `/* ... */` перед перевіркою CSS-літералів |

## 3. Результати другого проходу (Pass 2, після виправлень)

- **Статичні заборони та токени (`findings_count`):** `0` порушень across усіх 11 файлів (відсутні `#FFFFFF`/`white`, градієнти, `box-shadow`, `backdrop-filter`, `border-left`, шрифти `Inter`/`Geist`/`Space Grotesk`, набір `Lucide`, емодзі, тире в інтерфейсі, галочки у списках, pill-заокруглення).
- **SVG-іконки та обов'язковий контент:** кожна з іконок `.icon` має `aria-hidden="true"` і видимий текстовий підпис; усі 10 HTML-сторінок містять `lang="uk"`, дисклеймер «Контент про вправи демонстраційний, це не медична порада» та посилання «Політика конфіденційності».
- **Живі заміри у Google Chrome headless (375x667 для мобільних екранів, 1280x900 для `index.html`):**
  - горизонтальний скрол (`overflow`): `0` px на всіх 10 сторінках;
  - мінімальний обчислений розмір тексту (`minFontPx`): `17` px на всіх 10 сторінках;
  - кнопки менше 56x56 px (`smallBtns`): `0` на всіх 10 сторінках;
  - кнопки з радіусом не `10px` (`badBtnRadii`): `0` на всіх 10 сторінках;
  - низ головної кнопки на 375x667 (`ctaBottom`): `574` px у `screen-1-home.html` та `607` px у `screen-2-home-progress.html` (повністю видно без прокручування).

## 4. Візуальні докази

- [01-audit-home-375.png](screenshots/01-audit-home-375.png): Екран 1 (`375x667`), кнопка «Почати тренування» повністю вище згину.
- [02-audit-workout-375.png](screenshots/02-audit-workout-375.png): Екран 4 (`375x667`), активна вправа з ілюстрацією та таймером.
- [03-audit-index-1280.png](screenshots/03-audit-index-1280.png): Огляд прототипу та дизайн-системи на десктопі (`1280x900`).

## 5. Обмеження перевірки (що не перевірялося)

1. Не проводилося тестування зі скрін-рідерами Android TalkBack та Apple VoiceOver на фізичних пристроях.
2. Заміри зроблено у headless Chrome на Windows із підвантаженими шрифтами Google Fonts; поведінка в офлайн-режимі з резервним системним шрифтом на реальному iPhone SE або бюджетному Android окремо не тестувалася.
3. Макет у `design/` складається зі статичних HTML/CSS-сторінок без JavaScript-логіки; робота реального таймера зворотного відліку та живих фільтрів перевіряється окремо в задачі `#33`.
