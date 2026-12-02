# Рецепты

Каждый блок — скрипт целиком. Имена выходов (`paid`, `open`…) замените на выходы своего блока. Вывод под скриптом — первый прогон на сообщение «Здравствуйте! Где мой заказ 10452?».

## Статус заказа по API

Выходы: `paid`, `unpaid`, `not_found`. Пока идёт запрос, посетитель видит «Ищу…», потом оно заменяется ответом.

```mzs
include bot
include json
id = $message.captures(/\b(\d{4,10})\b/)?.dig(1) ?? (bot.get("order_id") ?? "")
if id.blank {
  bot.say("Напишите номер заказа — цифры из письма.")
  bot.exit("not_found")
  exit()
}
msg = bot.say("Ищу заказ ${id}…")
r = bot.http({url: "https://shop.example.com/api/orders/${id}"})
order = r["ok"] ? (try json.parse(r["body"]) else nil) : nil
if order == nil {
  bot.edit(msg, r["status"] == 404 ? "Заказ ${id} не найден." : "Сервис заказов не отвечает, попробуйте позже.")
  bot.exit("not_found")
  exit()
}
labels = {paid: "оплачен", pending: "ждёт оплаты", shipped: "отправлен"}
status = order["status"] ?? "unknown"
bot.set("order_id", id)
bot.set("order_status", status)
bot.edit(msg, "Заказ ${id}: **${labels[status] ?? status}**, сумма ${order["total"]} ₽")
bot.exit(status in ["paid", "shipped"] ? "paid" : "unpaid")
```

```text
Ищу заказ 10452…
✎ Заказ 10452: **отправлен**, сумма 3490 ₽
```

## Заявка в CRM: имя, телефон, подтверждение

Выход «дальше» — заявка отправлена. Спрашивает по шагу, ждёт ответа, проверяет телефон.

```mzs
include bot
include json
step = bot.get("lead_step") ?? ""
answer = $message.trim

fn ask(field, question, options = nil) {
  bot.set("lead_step", field)
  bot.say(question)
  bot.buttons(options) if options != nil
  bot.wait()
}

fn phone(s) {
  d = s.replace(/\D/, "")
  d = "7" + d.drop(1) if d.len == 11 && d.starts_with("8")
  d = "7" + d if d.len == 10
  d ~ /\A7\d{10}\z/ ? "+" + d : nil
}

if step == "lead_name" && !answer.blank {
  bot.set("lead_name", answer.capitalize)
} else if step == "lead_phone" {
  p = phone(answer)
  if p == nil { bot.say("Не похоже на номер. Пример: +7 999 123-45-67") } else { bot.set("lead_phone", p) }
} else if step == "confirm" && answer == "Нет" {
  bot.set("lead_name", "")
  bot.set("lead_phone", "")
} else if step == "confirm" && answer == "Да" {
  r = bot.http({
    method: "POST",
    url: "https://crm.example.com/api/leads",
    body: {name: bot.get("lead_name"), phone: bot.get("lead_phone")}.json,
  })
  bot.set("lead_step", "")
  bot.say(r["ok"] ? "Заявка принята, перезвоним за 15 минут." : "Не получилось отправить — напишите нам на почту.")
  bot.exit(r["ok"] ? "next" : "error")
  exit()
}

name = bot.get("lead_name") ?? ""
tel = bot.get("lead_phone") ?? ""
ask("lead_name", "Как к вам обращаться?") if name.blank
ask("lead_phone", "Ваш телефон?") if tel.blank
ask("confirm", "Проверьте: **${name}**, ${tel}. Всё верно?", ["Да", "Нет"])
```

```text
Как к вам обращаться?
```

## Часы работы

Выходы: `open`, `closed`. Часы сервера — UTC, переводите в свой пояс.

```mzs
include bot
include time
now = time.now.in_time_zone("Europe/Moscow")
weekend = now.wday == 0 || now.wday == 6
from = weekend ? 10 : 9
till = weekend ? 18 : 21
holidays = ["01-01", "01-02", "05-09"]
if !(now.strftime("%m-%d") in holidays) && now.hour >= from && now.hour < till {
  bot.exit("open")
} else {
  bot.say("Сейчас мы не работаем: будни 9–21, выходные 10–18 (МСК). Оставьте сообщение — ответим утром.")
  bot.exit("closed")
}
```

## Цена со скидкой и промокодом

Цена и количество — из переменных диалога, действующий промокод — переменная бота `promo`.

```mzs
include bot
price = bot.get("price").int
qty = max(bot.get("qty").int, 1)
codes = {(bot.store_get("promo") ?? "SALE10"): 10, "VIP20": 20}
promo = $message.upper.matches(/[A-Z0-9]{4,12}/).find { it in codes }
pct = codes[promo] ?? 0
pct = max(pct, 5) if qty >= 2
subtotal = price * qty
discount = (subtotal * pct / 100.0).round
fn rub(n) { n.str.replace(/\B(?=(\d{3})+(?!\d))/, " ") + " ₽" }
lines = ["${qty} × ${rub(price)} = ${rub(subtotal)}"]
lines.push("Скидка ${pct}%: −${rub(discount)}") if pct > 0
lines.push("**Итого: ${rub(subtotal - discount)}**")
bot.say(lines.join("\n"))
bot.set("total", subtotal - discount)
```

```text
2 × 1 500 ₽ = 3 000 ₽
Скидка 5%: −150 ₽
**Итого: 2 850 ₽**
```

## Разбор обращения нейросетью

Выходы: `order`, `price`, `human`. Нейросеть недоступна — простые правила.

```mzs
include bot
include llm
fn by_words(s) {
  match s.lower {
    /заказ|достав|трек/ -> "order"
    /цен|стоит|прайс/ -> "price"
    else -> "human"
  }
}
r = try llm.ask(
  "Сообщение клиента: ${$message}\nВерни JSON {\"intent\": \"order_status\" | \"price\" | \"other\", \"order_id\": строка или null}",
  {system: "Ты классифицируешь обращения в магазин.", json: true, temperature: 0, max_tokens: 60},
) else nil
intent = match r?.dig("intent") {
  "order_status" -> "order"
  "price" -> "price"
  nil -> by_words($message)
  else -> "human"
}
bot.set("order_id", r?.dig("order_id") ?? "")
bot.exit(intent)
bot.get("order_id")  # → "10452"
intent  # → "order"
```

## Курс по расписанию и пересчёт в диалоге

Скрипт по расписанию (например, `0 * * * *`) кладёт курс в переменную бота:

```mzs
include bot
include json
include time
r = bot.http({url: "https://api.example.com/rates?base=USD"})
raise("курс не получен: ${r["error"].blank ? r["status"] : r["error"]}") if !r["ok"]
rate = json.parse(r["body"]).dig("rates", "RUB")
raise("в ответе нет RUB") if rate == nil
bot.store_set("usd_rate", rate)
bot.store_set("usd_rate_at", time.now.strftime("%d.%m %H:%M"))
```

Скрипт в диалоге читает его без запросов:

```mzs
include bot
rate = (bot.store_get("usd_rate") ?? "0").float
sum = bot.get("price").int
if rate == 0 {
  bot.say("Курс пока неизвестен, попробуйте позже.")
  exit()
}
bot.say("${sum} ₽ ≈ ${"%.2f" % [sum / rate]} $ по курсу ${rate}")
```

```text
1500 ₽ ≈ 16.22 $ по курсу 92.5
```

## Каталог из API: кнопки и выбор

Первый прогон показывает товары кнопками, второй — получает выбор и заменяет вопрос ответом. Выход «дальше» — товар выбран.

```mzs
include bot
include json
r = bot.http({url: "https://cafe.example.com/products"})
items = r["ok"] ? (json.parse(r["body"])["items"] ?? []) : []
if items.empty {
  bot.say("Меню сейчас недоступно.")
  bot.exit("error")
  exit()
}
names = items.map { it["name"] }.take(10)
if (bot.get("menu_msg") ?? "").blank || !names.has($message.trim) {
  bot.set("menu_msg", bot.say("Выберите напиток:"))
  bot.buttons(names)
  bot.wait()
}
item = items.find { it["name"] == $message.trim }
bot.set("item", item["name"])
bot.set("item_price", item["price"])
bot.edit(bot.get("menu_msg"), "Вы выбрали: **${item["name"]}** — ${item["price"]} ₽")
bot.set("menu_msg", "")
```

```text
Выберите напиток:
[Капучино] [Латте] [Раф]
```

## Код из SMS: три попытки

Код прислал предыдущий блок и сохранил в `$sms_code`. Выходы: `yes` — код верный, `other` — попытки кончились.

```mzs
include bot
tries = (bot.get("code_tries") ?? "0").int
if tries > 0 && $message.trim == bot.get("sms_code") {
  bot.set("code_tries", 0)
  bot.exit("yes")
  exit()
}
if tries >= 3 {
  bot.set("code_tries", 0)
  bot.say("Код не подошёл 3 раза. Соединяю с менеджером.")
  bot.exit("other")
  exit()
}
bot.set("code_tries", tries + 1)
bot.say(tries == 0 ? "Введите код из SMS — 4 цифры." : "Код — 4 цифры. Осталось попыток: ${3 - tries}")
bot.wait()
```

```text
Введите код из SMS — 4 цифры.
```

## Ответ по ключевым словам

Без выходов: отвечает сам, неизвестное отправляет к оператору через переменную.

```mzs
include bot
faq = [
  [/достав|курьер|привез/, "Доставляем за 1–2 дня, по городу — бесплатно от 2000 ₽."],
  [/оплат|карт|налич/, "Оплата картой на сайте или курьеру при получении."],
  [/возврат|вернуть|обмен/, "Вернуть товар можно в течение 14 дней."],
  [/где.*заказ|статус|трек/, "Статус заказа — в письме или по номеру заказа здесь, в чате."],
]
s = $message.lower.replace("ё", "е")
hit = faq.find { s ~ it[0] }
if hit != nil {
  bot.say(hit[1])
} else {
  bot.set("need_operator", true)
  bot.say("Передам вопрос оператору — он ответит здесь.")
}
```

```text
Статус заказа — в письме или по номеру заказа здесь, в чате.
```
