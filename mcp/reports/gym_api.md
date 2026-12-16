# Тест gym_api

Автор сервера: Nerty677 (фронтенд). Запуск: 2026-12-16T17:03:45.572Z. Команда: `cd mcp && npm test`.

Результат: **8 з 8** викликів поводяться як очікується.

## Інструменти

- `find_workouts`: Фільтрує каталог сайту (app/data.js) за максимальною тривалістю і рівнем. Рівні: beginner (Початковий), intermediate (Середній). Повертає список від найкоротшого. Порожній список означає, що таких тренувань у каталозі немає.
- `workout_details`: Повертає опис, тривалість, рівень і послідовність вправ тренування з каталогу сайту. Невідомий id повертає помилку зі списком наявних id, без вигаданих даних.

## Виклики

| # | Вид | Інструмент | Аргументи | isError | Результат |
|---|---|---|---|---|---|
| 1 | успішний | `find_workouts` | `{"max_minutes":5,"level":"beginner"}` | false | PASS: До 5 хв для початківця |
| 2 | успішний | `workout_details` | `{"workout_id":"quick-five"}` | false | PASS: Відкрити знайдене за id |
| 3 | граничний | `find_workouts` | `{"max_minutes":4,"level":"beginner"}` | false | PASS: Ліміт менший за найкоротше: 4 хв |
| 4 | граничний | `find_workouts` | `{"max_minutes":12,"level":"intermediate"}` | false | PASS: Рівно на межі: 12 хв, середній рівень |
| 5 | неправильний | `find_workouts` | `{"max_minutes":5,"level":"expert"}` | true | PASS: Невідомий рівень "expert" |
| 6 | неправильний | `find_workouts` | `{"max_minutes":5.5,"level":"beginner"}` | true | PASS: Дробові хвилини 5.5 |
| 7 | неправильний | `workout_details` | `{"workout_id":"yoga-999"}` | true | PASS: Невідомий id "yoga-999" |
| 8 | неправильний | `workout_details` | `{"workout_id":"Quick Five!"}` | true | PASS: id з недозволеними символами |

## Фактичні відповіді

### 1. До 5 хв для початківця

Виклик: `find_workouts({"max_minutes":5,"level":"beginner"})`

Перевірки: ✔ немає помилки; ✔ знайдено 1; ✔ це quick-five; ✔ тривалість ≤ 5

```json
{
  "query": {
    "max_minutes": 5,
    "level": "beginner",
    "level_label": "Початковий"
  },
  "count": 1,
  "workouts": [
    {
      "id": "quick-five",
      "title": "Швидка розминка на 5 хвилин",
      "duration_minutes": 5,
      "level": "beginner",
      "level_label": "Початковий",
      "pace": "Дуже легкий",
      "chair": "Можна сидячи",
      "exercises_count": 4,
      "recommended_today": false
    }
  ],
  "message": "Знайдено 1. Відкрити деталі: workout_details з id.",
  "source": "app/data.js"
}
```

### 2. Відкрити знайдене за id

Виклик: `workout_details({"workout_id":"quick-five"})`

Перевірки: ✔ немає помилки; ✔ назва з каталогу; ✔ 4 вправи по порядку; ✔ сума вправ = 5 хв

```json
{
  "id": "quick-five",
  "title": "Швидка розминка на 5 хвилин",
  "description": "Чотири короткі вправи сидячи, коли часу мало: шия, плечі, руки й ноги.",
  "duration_minutes": 5,
  "exercises_total_seconds": 300,
  "duration_matches_exercises": true,
  "level": "beginner",
  "level_label": "Початковий",
  "pace": "Дуже легкий",
  "format": "Вдома",
  "chair": "Можна сидячи",
  "exercises": [
    {
      "order": 1,
      "id": "quick-neck",
      "title": "Повільні повороти голови",
      "duration_seconds": 75,
      "chair": "Можна сидячи",
      "how_to": "Сядьте рівно, опустіть плечі. Повільно поверніть голову праворуч, потім ліворуч. Не поспішайте і дихайте спокійно."
    },
    {
      "order": 2,
      "id": "quick-shoulders",
      "title": "Кола плечима",
      "duration_seconds": 75,
      "chair": "Можна сидячи",
      "how_to": "Руки вільно вздовж тіла. Повільно описуйте плечима кола назад. Якщо незручно, просто підніміть і опустіть плечі."
    },
    {
      "order": 3,
      "id": "quick-arms",
      "title": "Руки вперед на вдиху",
      "duration_seconds": 75,
      "chair": "Можна сидячи",
      "how_to": "На вдиху підніміть руки перед собою до зручної висоти. На видиху повільно опустіть. Не піднімайте вище, ніж комфортно."
    },
    {
      "order": 4,
      "id": "quick-knees",
      "title": "Коліна по черзі",
      "duration_seconds": 75,
      "chair": "Лише на стільці",
      "how_to": "Тримайтеся руками за край стійкого стільця. По черзі трохи підніміть праве і ліве коліно та м’яко поставте стопу."
    }
  ],
  "on_site": "https://denis0958724.github.io/GymAPP/app/#exercises → картка «Швидка розминка на 5 хвилин»",
  "source": "app/data.js"
}
```

### 3. Ліміт менший за найкоротше: 4 хв

Виклик: `find_workouts({"max_minutes":4,"level":"beginner"})`

Перевірки: ✔ не помилка, а порожній список; ✔ підказка про найкоротше

```json
{
  "query": {
    "max_minutes": 4,
    "level": "beginner",
    "level_label": "Початковий"
  },
  "count": 0,
  "workouts": [],
  "message": "У каталозі немає тренувань рівня «Початковий» до 4 хв. Найкоротше цього рівня триває 5 хв.",
  "source": "app/data.js"
}
```

### 4. Рівно на межі: 12 хв, середній рівень

Виклик: `find_workouts({"max_minutes":12,"level":"intermediate"})`

Перевірки: ✔ знайдено back-stretch

```json
{
  "query": {
    "max_minutes": 12,
    "level": "intermediate",
    "level_label": "Середній"
  },
  "count": 1,
  "workouts": [
    {
      "id": "back-stretch",
      "title": "Спокійна розтяжка для спини",
      "duration_minutes": 12,
      "level": "intermediate",
      "level_label": "Середній",
      "pace": "Помірний",
      "chair": "Можна сидячи",
      "exercises_count": 5,
      "recommended_today": false
    }
  ],
  "message": "Знайдено 1. Відкрити деталі: workout_details з id.",
  "source": "app/data.js"
}
```

### 5. Невідомий рівень "expert"

Виклик: `find_workouts({"max_minutes":5,"level":"expert"})`

Перевірки: ✔ isError; ✔ список рівнів

```json
MCP error -32602: Input validation error: Invalid arguments for tool find_workouts: level має бути одним із: beginner (Початковий), intermediate (Середній). at level
```

### 6. Дробові хвилини 5.5

Виклик: `find_workouts({"max_minutes":5.5,"level":"beginner"})`

Перевірки: ✔ isError; ✔ пояснення

```json
MCP error -32602: Input validation error: Invalid arguments for tool find_workouts: max_minutes має бути цілим числом хвилин. at max_minutes
```

### 7. Невідомий id "yoga-999"

Виклик: `workout_details({"workout_id":"yoga-999"})`

Перевірки: ✔ isError; ✔ немає вигаданих даних; ✔ список наявних id

```json
{
  "error": "Тренування з id «yoga-999» немає в каталозі app/data.js.",
  "available_ids": [
    "morning-joints",
    "chair-light",
    "back-stretch",
    "quick-five"
  ],
  "hint": "Знайдіть id через find_workouts."
}
```

### 8. id з недозволеними символами

Виклик: `workout_details({"workout_id":"Quick Five!"})`

Перевірки: ✔ isError; ✔ пояснення формату

```json
MCP error -32602: Input validation error: Invalid arguments for tool workout_details: workout_id містить лише малі латинські літери, цифри і дефіс. at workout_id
```

