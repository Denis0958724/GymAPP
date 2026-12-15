# UX-аудит макетів (Віха 1) і скіл для перевірки

13 грудня 2026 ми перевірили макети з гілки `design/screens-and-system` власним скілом **UX Clarity Inspector**. Оцінка зрозумілості: **75 / 100**. Знайдено 12 проблем, усі заведені на дошку як [#17–#28](https://github.com/Denis0958724/GymAPP/issues?q=label%3Aux).

## Що тут лежить

| Що | Де |
|---|---|
| Скіл (інструкція для ШІ-агента) | [`.claude/skills/ux-clarity-inspector/SKILL.md`](../../.claude/skills/ux-clarity-inspector/SKILL.md) |
| Звіт | [Markdown](report/UX_Clarity_Report.md) · [PDF](report/UX_Clarity_Report.pdf) · [Word](report/UX_Clarity_Report.docx) |
| Скріншоти з позначками проблем | [`screenshots/annotated`](screenshots/annotated) |
| Повні екрани на 375 / 768 / 1440 px | [`screenshots/full`](screenshots/full) |
| Картки на дошці (список і скріншоти) | [`board`](board) |

## Як запустити скіл ще раз

Скіл лежить у `.claude/skills`, тому Claude Code бачить його в цьому репозиторії сам. Достатньо написати:

> Перевір UX прототипу за скілом ux-clarity-inspector, Mobile-first, і заведи проблеми на дошку https://github.com/users/Denis0958724/projects/2

Повторний прогін робимо після виправлень із Зустрічі 2, щоб порівняти оцінку з 75 / 100.
