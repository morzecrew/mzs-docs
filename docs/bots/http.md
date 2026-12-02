# HTTP-запросы

`bot.http(req)` — запрос в интернет, как HTTP-блок сценария. Модуля `http` в скриптах ботов нет.

<!-- no-run -->
```mzs
include bot
r = bot.http({method: "POST", url: "https://…", headers: {"X-Key": "…"}, body: "…", timeout: 5})
```

| Поле запроса | |
|---|---|
| `url` | обязательно, `http://` или `https://`; только публичный интернет |
| `method` | `GET` (по умолчанию), `POST`, `PUT`, `PATCH`, `DELETE`, в любом регистре |
| `headers` | словарь строк; `User-Agent: MorzeBot/1.0` ставится сам |
| `body` | **строка** до 64 КБ; у `GET` не отправляется |
| `timeout` | секунды, не больше 5 (по умолчанию 5) |

| Поле ответа | |
|---|---|
| `ok` | `true` при статусе 200–299 |
| `status` | код ответа; `0` — ответа не было |
| `body` | тело ответа строкой, до 256 КБ (длиннее — обрезается молча) |
| `error` | `""` или причина: `"timeout"`, `"the host is not found"`, `"address not allowed: only the public internet"`… |

Заголовков ответа нет.

## GET и JSON

```mzs
include bot
include json
r = bot.http({url: "https://shop.example.com/api/orders/10452"})
r["ok"]  # → true
r["status"]  # → 200
order = json.parse(r["body"])
order["status"]  # → "shipped"
order["items"].map { it["name"] }  # → ["Чайник","Кружка"]
```

## Неудача — не исключение

`bot.http` не падает на неудачном запросе — смотрите `ok`. `error` у успешного ответа — `""`, а `""` истинна: проверять `r["error"]` бесполезно.

```mzs
include bot
r = bot.http({url: "https://shop.example.com/api/orders/1"})
r["ok"]  # → false
r["status"]  # → 404
r = bot.http({url: "https://no-such-host.invalid/"})
[r["status"], r["error"]]  # → [0,"the host is not found"]
```

Падает только запрос не словарём и четвёртый запрос за прогон.

## POST с JSON

`body` — строка: словарь кодируйте `.json`. `Content-Type` по умолчанию — `application/json`, если тело начинается с `{` или `[`, иначе `text/plain`.

```mzs
include bot
include json
lead = {name: bot.get("name"), phone: "+79991234567", source: "chatbot"}
r = bot.http({
  method: "POST",
  url: "https://crm.example.com/api/leads",
  headers: {"Authorization": "Bearer sk_test_123"},
  body: lead.json,
})
if r["ok"] {
  bot.set("lead_id", json.parse(r["body"])["id"])
  bot.say("Заявка принята ✅")
} else {
  bot.say("Не получилось, менеджер свяжется с вами.")
  bot.exit("error")
}
```

```text
Заявка принята ✅
```

Токен в коде видит владелец бота, посетитель — нет.

## Query-строка и форма

Текст посетителя в ссылке — только через `url.encode` или `url.query`:

```mzs
include url
q = url.query({q: "чай зелёный", limit: 3})
"https://shop.example.com/search?${q}"  # → "https://shop.example.com/search?q=%D1%87%D0%B0%D0%B9%20%D0%B7%D0%B5%D0%BB%D1%91%D0%BD%D1%8B%D0%B9&limit=3"
```

Форма — тот же `url.query` в теле и свой `Content-Type`:

```mzs
include bot
include url
r = bot.http({
  method: "POST",
  url: "https://forms.example.com/leads",
  headers: {"Content-Type": "application/x-www-form-urlencoded"},
  body: url.query({name: "Анна", msg: $message}),
})
r["status"]  # → 201
```

## Авторизация

```mzs
include crypto
include json
{"Authorization": "Basic ${crypto.base64("user:pass")}"}  # → {"Authorization":"Basic dXNlcjpwYXNz"}
body = {event: "lead", id: 7}.json
{"X-Signature": crypto.hmac("secret", body)}["X-Signature"].len  # → 64
```

## Несколько запросов сразу

До 3 запросов за прогон, каждый до 5 с, всё вместе — в 10 с прогона. Независимые запросы — параллельно, через [`async fn`](/language/async):

```mzs
include bot
include json
include tasks
async fn fetch(path) { bot.http({url: "https://api.example.com${path}"}) }
[rates, weather] = tasks.all([fetch("/rates"), fetch("/weather")])
usd = json.parse(rates["body"]).dig("rates", "RUB")
t = json.parse(weather["body"])["temp"]
bot.say("Доллар: ${usd} ₽, в Казани ${t}°")
```

```text
Доллар: 92.5 ₽, в Казани -3.4°
```

Задач одновременно — до 5. Ещё один общий счёт: не больше 10 запросов на одно сообщение посетителя у всех блоков сценария вместе (HTTP-блоки и `bot.http`).
