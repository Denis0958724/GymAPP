# MCP-сервери GymAPP

Три MCP-сервери, по одному на кожну роль. Усі працюють з реальними файлами репозиторію: окремих «демо-відповідей» немає.

| Сервер | Автор | Інструменти | Звідки бере дані |
|---|---|---|---|
| `gym_product` | Денис (PM) | `get_senior_requirements()`, `get_workout_flow(goal)` | `docs/proekt-komanda-doslidzhennia.md`, `docs/vymohy/stsenarii-zapusku.md` |
| `gym_design` | Ніка (дизайн) | `get_button_tokens()`, `check_action_button(width, height, font_size)` | `design/styles.css` (токени і `.btn`), `docs/design-prompt.md` (правила команди) |
| `gym_api` | Nerty677 (фронтенд) | `find_workouts(max_minutes, level)`, `workout_details(workout_id)` | `app/data.js`, той самий каталог, який показує сайт |

Документи читаються заново при кожному виклику: змінили документ або CSS, відповідь теж змінилася. Каталог `app/data.js` завантажується один раз під час старту сервера, тому після його зміни перезапустіть `gym_api`.

## Встановлення

Потрібен Node.js 18 або новіший.

```bash
cd mcp
npm install
```

## Підключення до агента

### Claude Code

У корені репозиторію вже лежить `.mcp.json` з трьома серверами. Запустіть `claude` з кореня репозиторію і погодьтеся підключити сервери. Перевірка:

```bash
claude mcp list
```

Має бути `gym_product`, `gym_design`, `gym_api`. Скіли команди в `.claude/skills/` вже знають ці інструменти.

### Claude Desktop

Відкрийте Settings → Developer → Edit Config і додайте сервери з повним шляхом до вашої копії репозиторію (приклад для Windows):

```json
{
  "mcpServers": {
    "gym_product": { "command": "node", "args": ["C:\\Users\\Ви\\GymAPP\\mcp\\gym_product\\server.js"] },
    "gym_design": { "command": "node", "args": ["C:\\Users\\Ви\\GymAPP\\mcp\\gym_design\\server.js"] },
    "gym_api": { "command": "node", "args": ["C:\\Users\\Ви\\GymAPP\\mcp\\gym_api\\server.js"] }
  }
}
```

Після збереження перезапустіть Claude Desktop.

### MCP Inspector (щоб показати один сервер на захисті)

```bash
npx @modelcontextprotocol/inspector node mcp/gym_api/server.js
```

Відкриється сторінка в браузері: Tools → List Tools → оберіть інструмент → введіть аргументи → Run Tool.

## Приклади викликів

Повні фактичні відповіді є у [`reports/`](reports/).

| Виклик | Що повертає |
|---|---|
| `gym_product.get_senior_requirements()` | ціль проєкту, 8 пріоритетних вимог, 7 критеріїв доступності, 4 критерії успіху, 3 персони, номери рядків джерел |
| `gym_product.get_workout_flow("home")` | 3 кроки, `max_actions: 1`, `within_limit: true`, 5 критеріїв успіху |
| `gym_product.get_workout_flow("yoga")` | `isError`: «Ціль «yoga» не описана…» і `available_goals`: home, chair, short, resume |
| `gym_design.get_button_tokens()` | 56×56, `.btn-full` від 64 px, шрифт 20 px / 700, фон `#1D5A38` (`--accent-green`), текст `#F7F4EE`, контраст 7.44:1 (AAA) |
| `gym_design.check_action_button(20, 20, 20)` | `passed: false`, 4 порушення: ширина і висота менші за 56 px і за мінімум WCAG 24 px |
| `gym_design.check_action_button(343, 64, 20)` | `passed: true`, 0 порушень |
| `gym_api.find_workouts(5, "beginner")` | 1 тренування: `quick-five`, «Швидка розминка на 5 хвилин» |
| `gym_api.workout_details("quick-five")` | 4 вправи по 75 с, `duration_matches_exercises: true` |
| `gym_api.workout_details("yoga-999")` | `isError`: «Тренування з id «yoga-999» немає в каталозі…» і `available_ids`, без вигаданих даних |

Приклад того, як агент формулює задачу (з реального запуску, [`reports/agent/zapusk-agenta.md`](reports/agent/zapusk-agenta.md)):

> Отримай вимоги до домашнього тренування для людей 60+ і сценарій для цілі home; перевір, чи кнопка старту 315×64 px зі шрифтом 20 px відповідає правилам команди; знайди тренування до 5 хвилин для початківця і відкрий його за id.

## Тести

```bash
cd mcp
npm test
```

Тест запускає кожен сервер як агент (по stdio, через MCP SDK), робить 22 виклики (успішні, граничні й неправильні) і зберігає фактичні відповіді:

- [`reports/gym_product.md`](reports/gym_product.md): 7 викликів;
- [`reports/gym_design.md`](reports/gym_design.md): 7 викликів;
- [`reports/gym_api.md`](reports/gym_api.md): 8 викликів;
- [`reports/results.json`](reports/results.json): усе разом, разом зі схемами інструментів.

Що перевіряють неправильні виклики: порожні та нечислові аргументи, від'ємні розміри, дробові хвилини, невідомий рівень, невідома ціль, невідомий id і id з недозволеними символами. Кожен повертає `isError` зі зрозумілим поясненням українською.

## Спільний сценарій для захисту

Агент бере вимоги (`gym_product`), перевіряє кнопку старту (`gym_design`), знаходить коротке тренування (`gym_api`) і порівнює все це з готовим сайтом.

```bash
python -m http.server 8765
```

```bash
cd mcp
npm run scenario
```

Скрипт робить ті самі 6 викликів, потім відкриває сайт на 375×667 через Playwright, вимірює справжню кнопку «Почати тренування» і передає її розміри в `check_action_button`, рахує дії до старту, відкриває знайдене тренування і звіряє назву, тривалість, рівень, кількість вправ, першу вправу і таймер. Останній результат: **16 з 16 збігів**, звіт [`reports/spilnyi-stsenarii.md`](reports/spilnyi-stsenarii.md) зі скріншотами.

Опублікований сайт: `GYMAPP_URL=https://denis0958724.github.io/GymAPP/app/ npm run scenario`. Якщо Playwright не встановлено, скрипт виконає MCP-частину і підкаже, як порівняти вручну.

## План захисту

1. **Денис:** запускає `gym_product` в Inspector або Claude, показує `get_senior_requirements()` і `get_workout_flow("home")`, потім `goal="yoga"` з помилкою.
2. **Ніка:** `gym_design`: `get_button_tokens()`, потім `check_action_button` з 20×20 (не проходить) і 343×64 (проходить).
3. **Nerty677:** `gym_api`: `find_workouts(5, "beginner")` → `workout_details("quick-five")`, потім `"yoga-999"` з помилкою.
4. **Разом:** `npm run scenario` або той самий запит агенту в Claude Code з трьома серверами, потім відкрити сайт і показати ту саму картку «Швидка розминка на 5 хвилин».

## Безпека

- Сервери лише читають файли репозиторію і нічого не пишуть, не ходять в інтернет і не потребують ключів.
- У звітах немає токенів, паролів і персональних даних: тільки дані з документів і каталогу.
