# `url` — ссылки и query-строки

```mzs
include url
```

::: info
Доступен в скриптах ботов.
:::

| Функция | Что делает |
|---|---|
| `url.parse(s)` | ссылка → словарь из 8 частей, всё раскодировано |
| `url.build(d)` | словарь → ссылка; любая часть необязательна |
| `url.encode(s)`, `url.decode(s)` | percent-encoding (RFC 3986): пробел → `%20` |
| `url.query(d)` | словарь → query-строка (`a=1&b=2`) |
| `url.parse_query(s)` | query-строка → словарь; `?` в начале можно |

Части ссылки: `scheme`, `user`, `password`, `host`, `port` (`int`, `0` — если не указан), `path`, `query` (словарь), `fragment`.

## Разобрать

```mzs
include url
u = url.parse("https://api.example.com:8443/v1/orders?page=2&sort=desc#top")
u["host"]  # → "api.example.com"
u["port"]  # → 8443
u["path"]  # → "/v1/orders"
u["query"]["page"]  # → "2"
u["fragment"]  # → "top"
url.parse("https://example.com/")["port"]  # → 0
url.parse("https://example.com/%D1%81%D1%87%D0%B5%D1%82%D0%B0/1")["path"]  # → "/счета/1"
```

## Собрать

```mzs
include url
url.build({scheme: "https", host: "api.example.com", path: "/v1/orders", query: {page: 2, sort: "desc"}})  # → "https://api.example.com/v1/orders?page=2&sort=desc"
url.build({path: "/a b"})  # → "/a%20b"
```

Поменять одну часть: `dup` — копия, `set` — замена.

```mzs
include url
u = url.parse("https://api.example.com/v1/orders?page=2")
url.build(u.dup.set("path", "/v1/invoices"))  # → "https://api.example.com/v1/invoices?page=2"
```

## Query-строка

```mzs
include url
url.query({q: "счёт 7", tag: ["a", "b"], page: 2, debug: nil})  # → "q=%D1%81%D1%87%D1%91%D1%82%207&tag=a&tag=b&page=2&debug="
url.parse_query("?q=a+b&tag=x&tag=y&flag")  # → {"q":"a b","tag":"x","flag":""}
```

- Массив повторяет ключ; `nil` — пустое значение; вложенный словарь — ошибка.
- При разборе повторный ключ даёт первое значение, `+` — пробел.

## Кодирование

```mzs
include url
url.encode("счёт 7")  # → "%D1%81%D1%87%D1%91%D1%82%207"
url.decode("%D1%81%D1%87%D1%91%D1%82%207")  # → "счёт 7"
url.encode("a+b")  # → "a%2Bb"
url.decode("a+b")  # → "a+b"
```

Ссылка с параметрами из переменных:

```mzs
include url
city = "Нижний Новгород"
"https://example.com/weather?" + url.query({city: city, days: 3})  # → "https://example.com/weather?city=%D0%9D%D0%B8%D0%B6%D0%BD%D0%B8%D0%B9%20%D0%9D%D0%BE%D0%B2%D0%B3%D0%BE%D1%80%D0%BE%D0%B4&days=3"
```

## Ошибки

Опечатка в ключе, кривая ссылка или `%` без кода — ошибка `argument`.

```mzs
include url
try url.build({schema: "https"}) else (e) -> e["kind"]  # → "argument"
try url.decode("100%") else (e) -> e["kind"]  # → "argument"
```
