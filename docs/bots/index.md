# Блок «Скрипт»

Блок сценария в конструкторе студии Morze, внутри — код на mzs. Каждый раз, когда диалог доходит до блока, скрипт выполняется сверху вниз и уходит по одному из выходов.

```mzs
include bot
bot.say("Привет, ${bot.get("name")}!")
```

```text
Привет, Анна!
```

Под примерами этого раздела — что увидит посетитель: сообщение, `📎` файл, `[кнопки]`, `✎` правка, `✕` удаление.

## Что получает скрипт

| Имя | Что это |
|---|---|
| `$message` | что посетитель написал сейчас (строка, может быть `""`) |
| `$client` | канал: `"web"`, `"telegram"`, `"cron"` (по расписанию) |
| `$telegram` | кто пишет в Telegram — словарь, в остальных каналах `nil` (ниже) |
| `bot.get("name")` | переменная диалога — строка или `nil` |

```mzs
include bot
$message  # → "Здравствуйте! Где мой заказ 10452?"
$client  # → "web"
bot.get("city")  # → "Казань"
bot.get("nope")  # → nil
```

В Telegram-диалоге `$telegram` — данные посетителя из Telegram. Числа — числа, `is_premium` — `true`/`false`, остальное — строки (`""`, если Telegram их не прислал). В виджете и по расписанию `$telegram == nil`.

| Поле | Что это |
|---|---|
| `user_id` | id пользователя в Telegram |
| `chat_id` | id чата с ботом (в личном чате равен `user_id`) — его берёт блок «Telegram» |
| `username` | ник без `@` |
| `first_name`, `last_name`, `full_name` | имя, фамилия и они вместе |
| `language_code` | язык приложения: `"ru"`, `"en"`… |
| `is_premium` | есть ли Telegram Premium |

```mzs
include bot
if $telegram {
  bot.set("name", $telegram["first_name"])
  bot.say("Здравствуйте, ${$telegram["first_name"]}!")  # → "Здравствуйте, Иван!"
}
```

Других `$`-переменных нет: `$name` в коде — `nil`. Переменные сценария читает только `bot.get` — подробнее в [«Данные бота»](./data).

## Выходы

| Выход | Когда |
|---|---|
| «дальше» | по умолчанию, или `bot.exit("next")` |
| свой выход | `bot.exit("имя")` — имя выхода блока |
| «ошибка» | `bot.exit("error")`, `raise`, ошибка выполнения, лимит |

`bot.exit` только выбирает выход — скрипт идёт дальше, побеждает последний вызов. Остановить скрипт — `exit()` или `return` на верхнем уровне.

```mzs
include bot
total = bot.get("price").int * bot.get("qty").int
if total >= 5000 {
  bot.exit("vip")
  exit()
}
bot.say("Сумма: ${total} ₽")
```

```text
Сумма: 3000 ₽
```

Неизвестное имя выхода — ошибка. Своих выходов у блока до 10, `next` и `error` есть всегда.

### «Ошибка» и `$script_error`

Упавший скрипт уходит в «ошибку», текст ошибки (до 1000 байт) — в переменной диалога `$script_error`. Что успели сделать `bot.say` и `bot.set` до падения — остаётся.

<!-- error -->
```mzs
include bot
id = $message.captures(/(\d+)/)?.dig(1)
raise("нет номера заказа") if id == nil
bot.say("Ищу заказ ${id}…")
raise("заказ ${id} не найден")
```

```text
raise: заказ 10452 не найден
```

Поймать ошибку можно `try` — тогда блок не уходит в «ошибку»: `x = try риск() else запасное`.

## Ожидание ответа

`bot.wait()` останавливает скрипт, блок ждёт следующего сообщения посетителя и запускает скрипт заново — с ответом в `$message`. Подробнее — [«Диалог и кнопки»](./dialog).

## Что доступно

| Модуль | Для чего |
|---|---|
| `bot` | сообщения, кнопки, переменные, выходы, `bot.http` |
| `llm` | нейросеть платформы — [«Нейросеть»](./llm) |
| `json`, `url`, `csv` | форматы данных |
| `time`, `date` | время; часы в UTC |
| `math`, `decimal` | вычисления, деньги |
| `crypto` | хэши, hmac, base64 |
| `path` | разбор путей |
| `tasks` | `tasks.all`, `tasks.race` для `async fn` |

Каждый подключается `include`: `include json`, затем `json.parse(s)`.

Недоступно: модули `http` (вместо него — [`bot.http`](./http)) и `io`, `rand`, `uuid`, `shuffle`, `sample`, `crypto.random`. `println` виден только в пробном запуске студии, посетителю — никогда.

### Файлы бота

Скрипты бота — файлы (`Анкета.mzs`, `lib/utils.mzs`). Блок запускает один файл, тот подключает другие как модули:

<!-- no-run -->
```mzs
include bot
include money from "lib/money"
bot.say("Итого: ${money.rub(bot.get("price").int)}")
```

Путь — от папки файла (`"utils"`, `"../lib/x"`) или от корня (`"/lib/x"`), `.mzs` можно не писать. Модуль экспортирует своё через `export fn` и сам пишет `include bot`, если он ему нужен.

## Скрипт по расписанию

Тот же блок с расписанием (cron, 5 полей, часовой пояс) запускается сам, без посетителя: `$client == "cron"`, `$message == ""`, `$telegram == nil`.

| Можно | Нельзя (ошибка, выход «ошибка») |
|---|---|
| `bot.http`, `llm.ask` | `bot.say`, `bot.file` |
| `bot.store_*` — переменные бота | `bot.edit`, `bot.delete` |
| `bot.get`, `bot.set` — живут только в этом прогоне | `bot.buttons`, `bot.wait` |
| `bot.exit` — например, к блоку «Telegram» | |

```mzs
include bot
include json
r = bot.http({url: "https://api.example.com/rates?base=USD"})
raise("курс не получен: ${r["status"]}") if !r["ok"]
rate = json.parse(r["body"]).dig("rates", "RUB")
bot.store_set("usd_rate", rate)
bot.store_get("usd_rate")  # → "92.5"
```

Блоков по расписанию — до 5 на бота, срабатывания — не чаще раза в 5 минут.
