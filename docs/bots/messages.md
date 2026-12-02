# Сообщения

| Функция | Что делает |
|---|---|
| `bot.say(text)` | сообщение посетителю → его id |
| `bot.edit(text)` | правит последнее сообщение бота → `true`/`false` |
| `bot.edit(id, text)` | правит сообщение с этим id → `true`/`false` |
| `bot.delete()` | удаляет последнее сообщение бота → `true`/`false` |
| `bot.delete(id)` | удаляет сообщение с этим id → `true`/`false` |
| `bot.file(url, caption?, name?)` | файл по ссылке → id сообщения |

## `bot.say`

```mzs
include bot
bot.say("Заказ **принят**")
bot.say("Номер: ${$message.captures(/\d+/)[0]}")
```

```text
Заказ **принят**
Номер: 10452
```

Пустая строка (или из одних пробелов) не отправляется, `bot.say` возвращает `nil`. Не строка — превращается в строку:

```mzs
include bot
bot.say("   ")  # → nil
bot.say(42) != nil  # → true
```

До 10 сообщений за прогон (вместе с `bot.file`), каждое — до 4000 байт (≈ 2000 букв кириллицы).

## Markdown

Текст `bot.say`, `bot.edit` и подписи `bot.file` — markdown: `**жирный**`, `*курсив*`, `[ссылка](https://…)`, `\n` — новая строка.

```mzs
include bot
items = ["Чайник — 2990 ₽", "Кружка ×2 — 500 ₽"]
bot.say("**Ваш заказ:**\n" + items.map { "• ${it}" }.join("\n"))
```

```text
**Ваш заказ:**
• Чайник — 2990 ₽
• Кружка ×2 — 500 ₽
```

HTML не работает — показывается как текст. Ссылки `javascript:`, `data:`, `vbscript:`, `file:` гасятся: текст может прийти от посетителя или чужого API.

## `bot.edit`

Правит уже отправленное сообщение у посетителя (виджет и Telegram). Без id — последнее сообщение бота, в том числе ответ ИИ или другого блока.

```mzs
include bot
id = bot.say("Ищу заказ…")
bot.edit(id, "Заказ 10452: **в пути**")  # → true
```

```text
Ищу заказ…
✎ Заказ 10452: **в пути**
```

`false` — нечего править: id не передан, а последнего сообщения нет. Пустой текст, `nil` или не id вместо id — ошибка.

Id живёт, пока жив диалог: сохраните его `bot.set` и правьте в следующем прогоне — после [`bot.wait()`](./dialog).

<!-- no-run -->
```mzs
include bot
bot.edit(bot.get("menu_msg"), "Вы выбрали: ${$message}")
```

До 10 правок за прогон, текст — до 4000 байт.

## `bot.delete`

```mzs
include bot
hold = bot.say("Минутку…")
bot.say("Заказ 10452 отправлен вчера.")
bot.delete(hold)  # → true
```

```text
Минутку…
Заказ 10452 отправлен вчера.
✕ Минутку…
```

`bot.delete()` без id удаляет последнее сообщение бота; после этого «последнего» нет до следующего `bot.say`, и `bot.delete()` вернёт `false`:

```mzs
include bot
bot.say("Минутку…")
bot.delete()  # → true
bot.delete()  # → false
```

До 10 удалений за прогон, отдельно от правок.

## `bot.file`

Отправляет файл по ссылке, как блок «Файл»: в виджете — вложение, в Telegram — документ. Сам файл лежит где угодно в интернете (S3, CDN, сайт).

```mzs
include bot
bot.file("https://cdn.example.com/price.pdf")
id = bot.file("https://cdn.example.com/inv/10452.pdf", "Ваш **счёт**", "Счёт-10452.pdf")
id != nil  # → true
```

```text
📎 price.pdf — https://cdn.example.com/price.pdf
📎 Счёт-10452.pdf — https://cdn.example.com/inv/10452.pdf
Ваш **счёт**
```

| Аргумент | |
|---|---|
| `url` | только `http://` или `https://` с хостом, до 4000 байт |
| `caption` | подпись, markdown, до 4000 байт; `nil` или `""` — без неё |
| `name` | имя файла, до 200 символов, без `/`; по умолчанию — из ссылки |

Файл — одно из 10 сообщений прогона. Его id берёт `bot.delete(id)`, но «последним сообщением» для `bot.edit()` и `bot.delete()` без id файл не становится.

<!-- error -->
```mzs
include bot
bot.file("ftp://files.example.com/price.pdf")
```

```text
is not a link to a file
```
