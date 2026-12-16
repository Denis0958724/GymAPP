# Тест gym_design

Автор сервера: Ніка (дизайн). Запуск: 2026-12-16T17:03:45.572Z. Команда: `cd mcp && npm test`.

Результат: **7 з 7** викликів поводяться як очікується.

## Інструменти

- `get_button_tokens`: Повертає розміри, шрифт, кольори, контраст і відступи головної дії («Почати тренування») з реальних токенів design/styles.css і правил команди з docs/design-prompt.md. Аргументів немає.
- `check_action_button`: Порівнює розміри кнопки з правилами команди GymAPP (мінімум 56×56 px, текст від 18 px, абсолютний мінімум WCAG 24 px) і повертає конкретні порушення з джерелом правила. Значення в CSS-пікселях.

## Виклики

| # | Вид | Інструмент | Аргументи | isError | Результат |
|---|---|---|---|---|---|
| 1 | успішний | `get_button_tokens` | `{}` | false | PASS: Токени головної кнопки |
| 2 | неправильний | `check_action_button` | `{"width":20,"height":20,"font_size":20}` | false | PASS: Кнопка 20×20 (шрифт 20) |
| 3 | успішний | `check_action_button` | `{"width":343,"height":64,"font_size":20}` | false | PASS: Правильна кнопка 343×64, шрифт 20 |
| 4 | граничний | `check_action_button` | `{"width":56,"height":56,"font_size":18}` | false | PASS: Рівно на межі 56×56, шрифт 18 |
| 5 | граничний | `check_action_button` | `{"width":55.5,"height":56,"font_size":20}` | false | PASS: Трохи менше межі: 55.5×56 |
| 6 | неправильний | `check_action_button` | `{"width":-5,"height":56,"font_size":20}` | true | PASS: Від'ємна ширина |
| 7 | неправильний | `check_action_button` | `{"width":"велика","height":56}` | true | PASS: Текст замість числа і пропущений font_size |

## Фактичні відповіді

### 1. Токени головної кнопки

Виклик: `get_button_tokens({})`

Перевірки: ✔ немає помилки; ✔ мінімум 56×56; ✔ повна ширина від 64 px; ✔ шрифт 20 px, 700; ✔ фон #1D5A38 з токена --accent-green; ✔ контраст AAA

```json
{
  "component": "Головна дія: <button class=\"btn btn-primary btn-full\">, наприклад «Почати тренування»",
  "size": {
    "min_width_px": 56,
    "min_height_px": 56,
    "full_width_min_height_px": 64,
    "width": "100%",
    "padding": "10px 14px",
    "border": "2px solid #2B2924",
    "border_radius_px": 10
  },
  "font": {
    "family": "'Atkinson Hyperlegible Next', 'PT Sans', system-ui, sans-serif",
    "size_px": 20,
    "weight": 700,
    "line_height": 1.2
  },
  "colors": {
    "background": {
      "token": "--accent-green",
      "value": "#1D5A38"
    },
    "text": {
      "token": "--text-on-accent",
      "value": "#F7F4EE"
    },
    "border": {
      "token": "--accent-green",
      "value": "#1D5A38"
    },
    "pressed_background": {
      "token": "--accent-green-active",
      "value": "#144228"
    }
  },
  "contrast": {
    "text_on_background": 7.44,
    "required_min": 4.5,
    "level": "AAA"
  },
  "spacing": {
    "icon_to_label_gap_px": 8,
    "min_gap_between_buttons_px": 16
  },
  "team_rules": {
    "min_button_width": {
      "value": 56,
      "source": "docs/design-prompt.md:59"
    },
    "min_button_height": {
      "value": 56,
      "source": "docs/design-prompt.md:59"
    },
    "min_gap_between_buttons": {
      "value": 16,
      "source": "docs/design-prompt.md:59"
    },
    "min_text_size": {
      "value": 18,
      "source": "docs/design-prompt.md:57"
    },
    "min_heading_size": {
      "value": 28,
      "source": "docs/design-prompt.md:57"
    },
    "radius_range": {
      "value": [
        8,
        12
      ],
      "source": "docs/design-prompt.md:61"
    },
    "min_contrast": {
      "value": 4.5,
      "source": "docs/design-prompt.md:54"
    },
    "wcag_main_action_min": {
      "value": 44,
      "source": "docs/proekt-komanda-doslidzhennia.md:370"
    },
    "wcag_absolute_min": {
      "value": 24,
      "source": "docs/proekt-komanda-doslidzhennia.md:370"
    }
  },
  "notes": [
    {
      "where": ".btn--compact (design/styles.css:361)",
      "note": "font-size 17px менше за правило «основний текст від 18px» (docs/design-prompt.md:57). Стосується компактних кнопок (фільтри, «Текст», «Допомога»), не головної дії.",
      "is_violation": true
    },
    {
      "where": ".btn gap (design/styles.css:343)",
      "note": "gap 8px це відстань між іконкою і підписом усередині кнопки. Між самими кнопками правило вимагає не менше 16px.",
      "is_violation": false
    }
  ],
  "sources": [
    "design/styles.css:9 (:root токени)",
    "design/styles.css:343 (.btn)",
    "design/styles.css:367 (.btn-full)",
    "design/styles.css:372 (.btn-primary)",
    "docs/design-prompt.md"
  ]
}
```

### 2. Кнопка 20×20 (шрифт 20)

Виклик: `check_action_button({"width":20,"height":20,"font_size":20})`

Перевірки: ✔ не проходить; ✔ порушена ширина і висота; ✔ порушено мінімум WCAG 24 px

```json
{
  "input": {
    "width": 20,
    "height": 20,
    "font_size": 20
  },
  "passed": false,
  "verdict": "Кнопка не відповідає правилам: 4 порушень.",
  "violations": [
    {
      "rule": "min_width_wcag_absolute",
      "severity": "критично",
      "actual_px": 20,
      "required_px": 24,
      "message": "Ширина 20px менше абсолютного мінімуму WCAG 24px. Людина 60+ промахнеться.",
      "source": "docs/proekt-komanda-doslidzhennia.md:370"
    },
    {
      "rule": "min_width",
      "severity": "критично",
      "actual_px": 20,
      "required_px": 56,
      "message": "Ширина 20px менше правила команди 56px. Збільште на 36px.",
      "source": "docs/design-prompt.md:59"
    },
    {
      "rule": "min_height_wcag_absolute",
      "severity": "критично",
      "actual_px": 20,
      "required_px": 24,
      "message": "Висота 20px менше абсолютного мінімуму WCAG 24px. Людина 60+ промахнеться.",
      "source": "docs/proekt-komanda-doslidzhennia.md:370"
    },
    {
      "rule": "min_height",
      "severity": "критично",
      "actual_px": 20,
      "required_px": 56,
      "message": "Висота 20px менше правила команди 56px. Збільште на 36px.",
      "source": "docs/design-prompt.md:59"
    }
  ],
  "warnings": [],
  "checked_against": {
    "min_width_px": 56,
    "min_height_px": 56,
    "min_font_size_px": 18,
    "button_font_token_px": 20,
    "wcag_absolute_min_px": 24
  }
}
```

### 3. Правильна кнопка 343×64, шрифт 20

Виклик: `check_action_button({"width":343,"height":64,"font_size":20})`

Перевірки: ✔ проходить; ✔ 0 порушень

```json
{
  "input": {
    "width": 343,
    "height": 64,
    "font_size": 20
  },
  "passed": true,
  "verdict": "Кнопка відповідає правилам команди для головної дії.",
  "violations": [],
  "warnings": [],
  "checked_against": {
    "min_width_px": 56,
    "min_height_px": 56,
    "min_font_size_px": 18,
    "button_font_token_px": 20,
    "wcag_absolute_min_px": 24
  }
}
```

### 4. Рівно на межі 56×56, шрифт 18

Виклик: `check_action_button({"width":56,"height":56,"font_size":18})`

Перевірки: ✔ проходить; ✔ попередження: шрифт менший за токен 20 px

```json
{
  "input": {
    "width": 56,
    "height": 56,
    "font_size": 18
  },
  "passed": true,
  "verdict": "Кнопка відповідає правилам команди для головної дії.",
  "violations": [],
  "warnings": [
    {
      "rule": "button_font_token",
      "actual_px": 18,
      "expected_px": 20,
      "message": "Шрифт 18px допустимий, але менший за токен головної кнопки 20px (design/styles.css:343)."
    }
  ],
  "checked_against": {
    "min_width_px": 56,
    "min_height_px": 56,
    "min_font_size_px": 18,
    "button_font_token_px": 20,
    "wcag_absolute_min_px": 24
  }
}
```

### 5. Трохи менше межі: 55.5×56

Виклик: `check_action_button({"width":55.5,"height":56,"font_size":20})`

Перевірки: ✔ не проходить; ✔ лише ширина

```json
{
  "input": {
    "width": 55.5,
    "height": 56,
    "font_size": 20
  },
  "passed": false,
  "verdict": "Кнопка не відповідає правилам: 1 порушень.",
  "violations": [
    {
      "rule": "min_width",
      "severity": "серйозно",
      "actual_px": 55.5,
      "required_px": 56,
      "message": "Ширина 55.5px менше правила команди 56px. Збільште на 0.5px.",
      "source": "docs/design-prompt.md:59"
    }
  ],
  "warnings": [],
  "checked_against": {
    "min_width_px": 56,
    "min_height_px": 56,
    "min_font_size_px": 18,
    "button_font_token_px": 20,
    "wcag_absolute_min_px": 24
  }
}
```

### 6. Від'ємна ширина

Виклик: `check_action_button({"width":-5,"height":56,"font_size":20})`

Перевірки: ✔ isError; ✔ пояснення

```json
MCP error -32602: Input validation error: Invalid arguments for tool check_action_button: width має бути більше 0 px. at width
```

### 7. Текст замість числа і пропущений font_size

Виклик: `check_action_button({"width":"велика","height":56})`

Перевірки: ✔ isError; ✔ пояснення про число

```json
MCP error -32602: Input validation error: Invalid arguments for tool check_action_button: width має бути числом у пікселях, наприклад 56. at width
font_size має бути числом у пікселях, наприклад 56. at font_size
```

