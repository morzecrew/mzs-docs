# `http` — клиент и сервер HTTP

```mzs
include http
```

::: warning
В скриптах ботов недоступен. Там запросы делает `bot.http({method, url, headers, body, timeout})` → `{ok, status, body, error}`: не больше 3 за запуск, до 5 с каждый, ошибкой не падает — проверяйте `r["ok"]`.
:::

| Функция | Что делает |
|---|---|
| `http.get(url, opts)` | GET → `{status, body, headers}` |
| `http.post(url, body, opts)` | POST; строка уходит как есть, остальное — JSON |
| `http.request(method, url, opts)` | любой метод; `opts`: `body`, `headers`, `timeout` |
| `http.serve(addr, routes, ready)` | запустить сервер; возвращается после `http.stop()` |
| `http.stop()` | остановить сервер (из обработчика) |
| `http.json(body, status = 200, headers = {})` | ответ с JSON |
| `http.text(body, status = 200, headers = {})` | ответ с текстом |

## Клиент

Ответ — словарь: `status` (`int`), `body` (строка), `headers` (имена в нижнем регистре). Статус 404 или 500 — не ошибка, а значение.

<!-- no-run -->
```mzs
include http
include json
r = http.get("https://api.example.com/orders?page=2", {headers: {"Authorization": "Bearer token"}, timeout: 5})
if r["status"] == 200 {
  orders = json.parse(r["body"])
  println(orders.len)
} else {
  println("ошибка ${r["status"]}")
}
```

<!-- no-run -->
```mzs
include http
http.post("https://api.example.com/orders", {sku: "A1", qty: 2})
http.post("https://api.example.com/log", "просто текст")
http.request("DELETE", "https://api.example.com/orders/7", {timeout: 3})
```

Ошибка — только сбой связи или таймаут (`opts.timeout`, по умолчанию 10 с): ошибка `http`, ловится `try`.

<!-- no-run -->
```mzs
include http
r = try http.get("http://localhost:9/x", {timeout: 2}) else (e) -> nil
```

Сетевому скрипту в терминале нужен общий таймаут побольше: `mzs -t 30s fetch.mzs`. Его исчерпание `try` не ловит.

<!-- error -->
```mzs
include http
http.get("example.com")
```

```text
url must start with http:// or https://
```

## Сервер

Ключ маршрута — `"МЕТОД /путь/{параметр}"`. Обработчик получает словарь запроса: `method`, `path`, `params`, `query`, `headers`, `body` (строка), `host`, `remote`.

<!-- no-run -->
```mzs
include http
include json

ITEMS = [{id: 1, name: "стрижка"}, {id: 2, name: "бритьё"}]

http.serve(":8080", {
  "GET /health": { (_) -> "ok" },
  "GET /item/{id}": { (req) ->
    item = ITEMS.find { it["id"] == req["params"]["id"].int }
    item ?? http.json({error: "не найдено"}, 404)
  },
  "POST /order": { (req) ->
    order = json.parse(req["body"])
    http.json({ok: true, qty: order["qty"]}, 201)
  },
  "GET /shutdown": { (_) -> http.stop(); "bye" },
}, { (url) -> println("слушаю ${url}") })
```

```sh
mzs -t 1h server.mzs
curl localhost:8080/item/2
```

| Обработчик вернул | Ответ |
|---|---|
| `nil` | 204 без тела |
| строку | 200, `text/plain` |
| словарь с `status` | этот статус, `body`, `headers` |
| другое значение | 200, JSON |

```mzs
include http
http.json({a: 1}, 201)  # → {"status":201,"body":"{\"a\":1}","headers":{"content-type":"application/json; charset=utf-8"}}
http.text("нет", 418)  # → {"status":418,"body":"нет","headers":{"content-type":"text/plain; charset=utf-8"}}
```

- Запросы обрабатываются по одному.
- Каждый запрос — с новым лимитом шагов и времени; упавший обработчик даёт 500, сервер работает дальше.
- Не тот путь — 404, не тот метод — 405.

## Сервер и клиент в одном скрипте

`":0"` — свободный порт; `ready` получает адрес, когда сервер готов.

```mzs
include http
async fn client(base) {
  a = http.get(base + "/item/2")
  b = http.get(base + "/item/9")
  http.get(base + "/stop")
  [a["status"], b["status"], b["body"]]
}
t = nil
http.serve(":0", {
  "GET /item/{id}": { (req) ->
    if req["params"]["id"] == "2" { {id: 2} } else { http.json({error: "нет"}, 404) }
  },
  "GET /stop": { (_) -> http.stop(); "bye" },
}, { (url) -> t = client(url) })
t.await  # → [200,404,"{\"error\":\"нет\"}"]
```
