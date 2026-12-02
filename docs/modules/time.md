# `time` и `date` — дата и время

```mzs
include time
include date
```

::: info
Доступен в скриптах ботов. Часы там в UTC — для Москвы `.in_time_zone("Europe/Moscow")`.
:::

В терминале модулям нужны часы: `mzs --time script.mzs`. Без флага `include time` — ошибка.

| Функция | Что делает |
|---|---|
| `time.now` | текущий момент |
| `time.parse(s)` | строка → время; формат угадывается |
| `time.parse(s, layout)` | строка → время по формату (`"%d %B %Y"`) |
| `time.at(unix)` | секунды Unix → время |
| `time.mono()` | секунды монотонных часов, `float` — для замеров |
| `date.today` | сегодня, 00:00 |
| `date.parse(s)` | `time.parse`, обрезанный до полуночи |

| Метод времени | Что делает |
|---|---|
| `t.year` `t.month` `t.day` `t.hour` `t.min` `t.sec` | поля, `int` |
| `t.wday`, `t.yday` | день недели (воскресенье — 0), день года |
| `t.to_date` | тот же день, 00:00 |
| `t.int`, `t.ms` | секунды и миллисекунды Unix |
| `t.str` | RFC 3339 |
| `t.strftime(layout)` | форматирование |
| `t.in_time_zone(tz)` | тот же момент в другом поясе |
| `n.seconds` `n.minutes` `n.hours` `n.days` `n.weeks` | длительность в секундах, `int` |

## Разбор

```mzs
include time
time.parse("2026-03-05 14:30")  # → 2026-03-05T14:30:00Z
time.parse("05.03.2026")  # → 2026-03-05T00:00:00Z
time.parse("2026-03-05T14:30:00+03:00")  # → 2026-03-05T14:30:00+03:00
time.parse("05 March 2026", "%d %B %Y")  # → 2026-03-05T00:00:00Z
time.at(1772721015)  # → 2026-03-05T14:30:15Z
try time.parse("вчера") else (e) -> e["kind"]  # → "argument"
```

Даты через точку и слэш читаются «день первым».

## Поля и формат

```mzs
include time
t = time.parse("2026-03-05 14:30:15")
[t.year, t.month, t.day, t.hour, t.min, t.sec]  # → [2026,3,5,14,30,15]
t.wday  # → 4
t.int  # → 1772721015
t.strftime("%d.%m.%Y %H:%M")  # → "05.03.2026 14:30"
t.strftime("%-d %B, %A")  # → "5 March, Thursday"
```

| | | | |
|---|---|---|---|
| `%Y` год | `%y` год, 2 цифры | `%m` месяц | `%d` день |
| `%H` час | `%M` минута | `%S` секунда | `%j` день года |
| `%a` Thu | `%A` Thursday | `%b` Mar | `%B` March |
| `%p` AM/PM | `%z` +0300 | `%Z` MSK | `%%` знак `%` |
| `%s` секунды Unix | `%L` миллисекунды | `%f` микросекунды | `%-d`, `%-m` без нуля |

Названия месяцев и дней — только английские. Неизвестная директива — ошибка.

## Арифметика

Длительность — целые секунды: `время + int`, `время - время`.

```mzs
include time
t = time.parse("2026-03-05 14:30")
(t + 90.minutes).strftime("%H:%M")  # → "16:00"
(t - 2.hours).strftime("%H:%M")  # → "12:30"
(t + 1.weeks).strftime("%d.%m")  # → "12.03"
time.parse("2026-03-06") - time.parse("2026-03-05")  # → 86400
(time.parse("2026-03-10") - time.parse("2026-03-05")) / 1.days  # → 5
t < t + 1  # → true
```

## Часовые пояса

```mzs
include time
t = time.parse("2026-03-05 14:30")
t.in_time_zone("Europe/Moscow").strftime("%H:%M %Z")  # → "17:30 MSK"
t.in_time_zone("Europe/Moscow") == t  # → true
```

## Даты

```mzs
include date
date.parse("2026-03-05 14:30")  # → 2026-03-05T00:00:00Z
type(date.today)  # → "time"
```

## Расписание

```mzs
include time
start = time.parse("2026-03-05 09:00")
(0..<3).each { (i) ->
  s = start + (i * 45).minutes
  println("${s.strftime("%H:%M")}–${(s + 45.minutes).strftime("%H:%M")}")
}
```

```text
09:00–09:45
09:45–10:30
10:30–11:15
```

## Замер времени

```mzs
include time
t0 = time.mono()
(1..100000).sum
took = time.mono() - t0
took >= 0  # → true
```
