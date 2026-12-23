---
workshop: Making field notes
summary: Bring a notebook and a pen.
capacity: 12
status: Planned
location: Studio A
registrationDate: 2026-12-01
workshopDate: 2026-12-05
doorTime: 09:30
setupTime: 2026-12-05T09:00
---

Each row edits the same property in both columns. Click or tab into a plain field to try it.

Turn on **Prefer plain input fields** in Meta Bind's settings to use plain styling by default. The table uses explicit appearances so you can compare them with the preference on or off.

| Field | Default | Plain |
| --- | --- | --- |
| Text | `INPUT[text(appearance(default)):workshop]` | `INPUT[text(appearance(plain)):workshop]` |
| Text area | `INPUT[textArea(appearance(default)):summary]` | `INPUT[textArea(appearance(plain)):summary]` |
| Number | `INPUT[number(appearance(default)):capacity]` | `INPUT[number(appearance(plain)):capacity]` |
| Inline select | `INPUT[inlineSelect(options(Planned, Confirmed, Done), appearance(default)):status]` | `INPUT[inlineSelect(options(Planned, Confirmed, Done), appearance(plain)):status]` |
| Suggester | `INPUT[suggester(options(Studio A, Studio B, Online), appearance(default)):location]` | `INPUT[suggester(options(Studio A, Studio B, Online), appearance(plain)):location]` |
| Date | `INPUT[date(appearance(default)):registrationDate]` | `INPUT[date(appearance(plain)):registrationDate]` |
| Date picker | `INPUT[datePicker(appearance(default)):workshopDate]` | `INPUT[datePicker(appearance(plain)):workshopDate]` |
| Time | `INPUT[time(appearance(default)):doorTime]` | `INPUT[time(appearance(plain)):doorTime]` |
| Date and time | `INPUT[dateTime(appearance(default)):setupTime]` | `INPUT[dateTime(appearance(plain)):setupTime]` |

## In a sentence

The workshop is `INPUT[text(appearance(plain)):workshop]` and can seat `INPUT[number(appearance(plain)):capacity]` people.
