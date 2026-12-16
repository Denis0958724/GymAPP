export const WORKOUTS = [
  {
    id: 'morning-joints',
    title: 'Ранкова розминка для суглобів',
    shortTitle: 'Ранкова розминка',
    description: 'Плавні рухи для шиї, плечей і рук у зручному для вас темпі.',
    durationMinutes: 8,
    pace: 'Спокійний',
    level: 'beginner',
    levelLabel: 'Початковий',
    format: 'Вдома',
    recommended: true,
    chairMode: 'seated',
    chairLabel: 'Можна сидячи',
    exercises: [
      {
        id: 'neck-turns',
        title: 'Плавні повороти голови',
        shortDescription: 'Повільні повороти головою вправо і вліво без різких рухів.',
        instruction: 'Сядьте або станьте рівно, опустіть плечі. Повільно поверніть голову праворуч, затримайтеся на мить і плавно поверніть ліворуч.',
        durationSec: 120,
        chairMode: 'seated',
        chairLabel: 'Можна сидячи',
        illustrationType: 'neck',
        illustrationCaption: 'Плавні повороти голови у зручному темпі'
      },
      {
        id: 'shoulder-circles',
        title: "М'які кола плечима",
        shortDescription: 'Спокійні кругові рухи плечима назад і вперед для зняття скутості.',
        instruction: "Сядьте рівно на стільці та опустіть руки вздовж тіла. Повільно описуйте плечима м'які кола назад і дихайте спокійно.",
        durationSec: 120,
        chairMode: 'seated',
        chairLabel: 'Можна сидячи',
        illustrationType: 'shoulders',
        illustrationCaption: 'Виконання сидячи на стільці'
      },
      {
        id: 'arm-raises',
        title: 'Підйом рук зі вдихом',
        shortDescription: 'Плавне піднімання рук перед собою у комфортному для плечей темпі.',
        instruction: 'На спокійному вдиху плавно підніміть руки перед собою до зручної висоти. На видиху повільно опустіть руки вниз.',
        durationSec: 120,
        chairMode: 'seated',
        chairLabel: 'Можна сидячи',
        illustrationType: 'arms',
        illustrationCaption: 'Підйом рук перед собою на комфортному рівні'
      },
      {
        id: 'seated-knee-lifts',
        title: 'Піднімання колін сидячи',
        shortDescription: 'Почергове легке піднімання ніг сидячи на стільці для рухливості суглобів.',
        instruction: 'Сядьте на стійкий стілець, спираючись спиною. По черзі плавно піднімайте праве і ліве коліно та обережно опускайте стопу.',
        durationSec: 120,
        chairMode: 'chair-only',
        chairLabel: 'Лише на стільці',
        illustrationType: 'knees',
        illustrationCaption: 'Виконуйте лише сидячи на стійкому стільці'
      }
    ]
  },
  {
    id: 'chair-light',
    title: 'Легка зарядка на стільці',
    shortTitle: 'Зарядка на стільці',
    description: 'Усі рухи виконуються сидячи на стійкому стільці без навантаження на коліна.',
    durationMinutes: 10,
    pace: 'Дуже легкий',
    level: 'beginner',
    levelLabel: 'Початковий',
    format: 'Вдома',
    recommended: false,
    chairMode: 'chair-only',
    chairLabel: 'Лише на стільці',
    exercises: [
      {
        id: 'wrist-warm',
        title: 'Розминка кистей і пальців',
        shortDescription: 'Легке стискання долонь та плавні оберти зап’ястями сидячи.',
        instruction: 'Покладіть передпліччя зручно перед собою. Повільно стискайте й розтискайте пальці, потім зробіть м’які кола кистями.',
        durationSec: 150,
        chairMode: 'chair-only',
        chairLabel: 'Лише на стільці',
        illustrationType: 'arms',
        illustrationCaption: 'Вправа сидячи на стільці без навантаження на ноги'
      },
      {
        id: 'chair-shoulders',
        title: 'Кола плечима сидячи',
        shortDescription: 'Почергове та одночасне піднімання плечей у спокійному темпі.',
        instruction: 'Тримайте спину рівною на стільці. На вдиху трохи підніміть плечі, на видиху м’яко опустіть їх вниз.',
        durationSec: 150,
        chairMode: 'chair-only',
        chairLabel: 'Лише на стільці',
        illustrationType: 'shoulders',
        illustrationCaption: 'Виконання сидячи на стійкому стільці'
      },
      {
        id: 'chair-torso',
        title: 'М’які повороти тулуба',
        shortDescription: 'Невеликі плавні повороти корпусу праворуч і ліворуч сидячи.',
        instruction: 'Поставте стопи на підлогу. Покладіть долоні на коліна і плавно поверніть плечі трохи праворуч, потім ліворуч.',
        durationSec: 150,
        chairMode: 'chair-only',
        chairLabel: 'Лише на стільці',
        illustrationType: 'neck',
        illustrationCaption: 'Плавний поворот тулуба сидячи на стільці'
      },
      {
        id: 'chair-leg-extend',
        title: 'Випрямлення ніг сидячи',
        shortDescription: 'Почергове спокійне випрямлення колін без поспіху.',
        instruction: 'Тримайтеся руками за край стільця. Повільно випряміть одну ногу вперед, потягніть носок на себе та опустіть.',
        durationSec: 150,
        chairMode: 'chair-only',
        chairLabel: 'Лише на стільці',
        illustrationType: 'knees',
        illustrationCaption: 'Виконуйте лише сидячи на стійкому стільці'
      }
    ]
  },
  {
    id: 'back-stretch',
    title: 'Спокійна розтяжка для спини',
    shortTitle: 'Розтяжка для спини',
    description: "Поступове розслаблення м'язів спини та плечового поясу після сну або прогулянки.",
    durationMinutes: 12,
    pace: 'Помірний',
    level: 'intermediate',
    levelLabel: 'Середній',
    format: 'Вдома',
    recommended: false,
    chairMode: 'seated',
    chairLabel: 'Можна сидячи',
    exercises: [
      {
        id: 'deep-breath',
        title: 'Глибоке дихання з розкриттям грудей',
        shortDescription: 'Спокійний вдих із легким відведенням плечей назад.',
        instruction: 'Сядьте чи станьте рівно. Вдихніть носом, плавно розкриваючи грудну клітку, та повільно видихніть ротом.',
        durationSec: 120,
        chairMode: 'seated',
        chairLabel: 'Можна сидячи',
        illustrationType: 'shoulders',
        illustrationCaption: 'Спокійне дихання і розкриття плечей'
      },
      {
        id: 'side-reach',
        title: 'М’який нахил убік',
        shortDescription: 'Легке витягнення бокових м’язів без сильного напруження.',
        instruction: 'Підніміть одну руку до зручного рівня і зробіть легкий нахил у протилежний бік. Потім змініть сторону.',
        durationSec: 150,
        chairMode: 'seated',
        chairLabel: 'Можна сидячи',
        illustrationType: 'arms',
        illustrationCaption: 'Комфортний нахил без різких рухів'
      },
      {
        id: 'cat-cow-seated',
        title: 'Плавне округлення спини сидячи',
        shortDescription: 'М’яке прогинання й округлення спини з опорою долонями на коліна.',
        instruction: 'Покладіть руки на коліна. На видиху м’яко округліть спину, на вдиху спокійно випрямтеся та подивіться вперед.',
        durationSec: 150,
        chairMode: 'chair-only',
        chairLabel: 'Лише на стільці',
        illustrationType: 'shoulders',
        illustrationCaption: 'Виконання сидячи з опорою на коліна'
      },
      {
        id: 'neck-tilt',
        title: 'Легкі нахили голови до плеча',
        shortDescription: 'Зняття напруги з шиї та верхньої частини спини.',
        instruction: 'Опустіть плечі вниз. Обережно нахиліть вухо до правого плеча на кілька секунд, потім до лівого.',
        durationSec: 150,
        chairMode: 'seated',
        chairLabel: 'Можна сидячи',
        illustrationType: 'neck',
        illustrationCaption: 'Спокійне розслаблення шиї'
      },
      {
        id: 'ankle-roll',
        title: 'Оберти стопами та завершальний видих',
        shortDescription: 'Плавні рухи стопами для легкого кровообігу та відпочинку.',
        instruction: 'Сидячи на стільці, трохи підніміть стопу й зробіть кілька повільних кіл у кожен бік. Завершіть спокійним вдихом.',
        durationSec: 150,
        chairMode: 'chair-only',
        chairLabel: 'Лише на стільці',
        illustrationType: 'knees',
        illustrationCaption: 'Спокійне завершення розтяжки сидячи'
      }
    ]
  },
  {
    id: 'quick-five',
    title: 'Швидка розминка на 5 хвилин',
    shortTitle: 'Розминка 5 хвилин',
    description: 'Чотири короткі вправи сидячи, коли часу мало: шия, плечі, руки й ноги.',
    durationMinutes: 5,
    pace: 'Дуже легкий',
    level: 'beginner',
    levelLabel: 'Початковий',
    format: 'Вдома',
    recommended: false,
    chairMode: 'seated',
    chairLabel: 'Можна сидячи',
    exercises: [
      {
        id: 'quick-neck',
        title: 'Повільні повороти голови',
        shortDescription: 'Кілька спокійних поворотів голови праворуч і ліворуч.',
        instruction: 'Сядьте рівно, опустіть плечі. Повільно поверніть голову праворуч, потім ліворуч. Не поспішайте і дихайте спокійно.',
        durationSec: 75,
        chairMode: 'seated',
        chairLabel: 'Можна сидячи',
        illustrationType: 'neck',
        illustrationCaption: 'Плавні повороти голови сидячи'
      },
      {
        id: 'quick-shoulders',
        title: 'Кола плечима',
        shortDescription: 'М’які кола плечима назад, щоб зняти скутість.',
        instruction: 'Руки вільно вздовж тіла. Повільно описуйте плечима кола назад. Якщо незручно, просто підніміть і опустіть плечі.',
        durationSec: 75,
        chairMode: 'seated',
        chairLabel: 'Можна сидячи',
        illustrationType: 'shoulders',
        illustrationCaption: 'Кола плечима сидячи на стільці'
      },
      {
        id: 'quick-arms',
        title: 'Руки вперед на вдиху',
        shortDescription: 'Плавно підніміть руки перед собою і опустіть.',
        instruction: 'На вдиху підніміть руки перед собою до зручної висоти. На видиху повільно опустіть. Не піднімайте вище, ніж комфортно.',
        durationSec: 75,
        chairMode: 'seated',
        chairLabel: 'Можна сидячи',
        illustrationType: 'arms',
        illustrationCaption: 'Руки перед собою на комфортній висоті'
      },
      {
        id: 'quick-knees',
        title: 'Коліна по черзі',
        shortDescription: 'Легке почергове піднімання колін сидячи.',
        instruction: 'Тримайтеся руками за край стійкого стільця. По черзі трохи підніміть праве і ліве коліно та м’яко поставте стопу.',
        durationSec: 75,
        chairMode: 'chair-only',
        chairLabel: 'Лише на стільці',
        illustrationType: 'knees',
        illustrationCaption: 'Виконуйте лише сидячи на стійкому стільці'
      }
    ]
  }
];

export const LEVELS = {
  beginner: 'Початковий',
  intermediate: 'Середній'
};

export const DEFAULT_WORKOUT_ID = 'morning-joints';

export function getWorkoutById(workoutId) {
  return WORKOUTS.find((w) => w.id === workoutId) || WORKOUTS[0];
}

export function getExerciseIllustrationSvg(type) {
  const commonChair = `
    <line x1="24" y1="150" x2="216" y2="150" stroke="#48453E" stroke-width="3" stroke-linecap="round"></line>
    <path d="M72 60V150" stroke="#48453E" stroke-width="4" stroke-linecap="round"></path>
    <path d="M72 108H130" stroke="#48453E" stroke-width="4" stroke-linecap="round"></path>
    <path d="M126 108V150" stroke="#48453E" stroke-width="4" stroke-linecap="round"></path>
  `;

  if (type === 'neck') {
    return `
      <svg class="exercise-illustration" viewBox="0 0 240 165" fill="none" role="img" aria-label="Схема виконання вправи: плавні повороти голови сидячи">
        ${commonChair}
        <circle cx="104" cy="36" r="14" stroke="#1B1A17" stroke-width="4" fill="#FBF9F4"></circle>
        <path d="M104 50V100H138L142 146" stroke="#1B1A17" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>
        <path d="M104 64L126 88L142 88" stroke="#1D5A38" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>
        <path d="M78 34C72 28 76 18 88 18" stroke="#1D5A38" stroke-width="3" stroke-linecap="round"></path>
        <path d="M130 34C136 28 132 18 120 18" stroke="#1D5A38" stroke-width="3" stroke-linecap="round"></path>
      </svg>
    `;
  }

  if (type === 'arms') {
    return `
      <svg class="exercise-illustration" viewBox="0 0 240 165" fill="none" role="img" aria-label="Схема виконання вправи: плавне піднімання рук перед собою">
        ${commonChair}
        <circle cx="104" cy="36" r="14" stroke="#1B1A17" stroke-width="4" fill="#FBF9F4"></circle>
        <path d="M104 50V100H138L142 146" stroke="#1B1A17" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>
        <path d="M104 62L148 48" stroke="#1D5A38" stroke-width="4" stroke-linecap="round"></path>
        <path d="M148 34V62" stroke="#1D5A38" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 5"></path>
        <polyline points="142 40 148 34 154 40" stroke="#1D5A38" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></polyline>
      </svg>
    `;
  }

  if (type === 'knees') {
    return `
      <svg class="exercise-illustration" viewBox="0 0 240 165" fill="none" role="img" aria-label="Схема виконання вправи: почергове піднімання колін сидячи на стільці">
        ${commonChair}
        <circle cx="104" cy="36" r="14" stroke="#1B1A17" stroke-width="4" fill="#FBF9F4"></circle>
        <path d="M104 50V100H138L142 146" stroke="#1B1A17" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>
        <path d="M104 100L148 84L154 118" stroke="#1D5A38" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>
        <path d="M164 80V108" stroke="#1D5A38" stroke-width="3" stroke-linecap="round"></path>
        <polyline points="158 86 164 80 170 86" stroke="#1D5A38" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></polyline>
      </svg>
    `;
  }

  // Default: shoulders (matches design/screen-4-workout.html)
  return `
    <svg class="exercise-illustration" viewBox="0 0 240 165" fill="none" role="img" aria-label="Схема виконання вправи сидячи на стільці: плавні оберти плечима">
      ${commonChair}
      <circle cx="104" cy="36" r="14" stroke="#1B1A17" stroke-width="4" fill="#FBF9F4"></circle>
      <path d="M104 50V100H138L142 146" stroke="#1B1A17" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>
      <path d="M104 64L130 84L146 80" stroke="#1D5A38" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path>
      <path d="M84 64C76 54 84 44 94 48" stroke="#1D5A38" stroke-width="3" stroke-linecap="round"></path>
      <path d="M124 64C134 54 126 44 116 48" stroke="#1D5A38" stroke-width="3" stroke-linecap="round"></path>
    </svg>
  `;
}
