# `url` — links and query strings

```mzs
include url
```

::: info
Available in bot scripts.
:::

| Function | What it does |
|---|---|
| `url.parse(s)` | a link → a dict of 8 parts, all decoded |
| `url.build(d)` | a dict → a link; every part is optional |
| `url.encode(s)`, `url.decode(s)` | percent-encoding (RFC 3986): space → `%20` |
| `url.query(d)` | a dict → a query string (`a=1&b=2`) |
| `url.parse_query(s)` | a query string → a dict; a leading `?` is fine |

Parts of a link: `scheme`, `user`, `password`, `host`, `port` (`int`, `0` if not given), `path`, `query` (a dict), `fragment`.

## Parsing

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

## Building

```mzs
include url
url.build({scheme: "https", host: "api.example.com", path: "/v1/orders", query: {page: 2, sort: "desc"}})  # → "https://api.example.com/v1/orders?page=2&sort=desc"
url.build({path: "/a b"})  # → "/a%20b"
```

To change one part: `dup` copies, `set` replaces.

```mzs
include url
u = url.parse("https://api.example.com/v1/orders?page=2")
url.build(u.dup.set("path", "/v1/invoices"))  # → "https://api.example.com/v1/invoices?page=2"
```

## Query string

```mzs
include url
url.query({q: "счёт 7", tag: ["a", "b"], page: 2, debug: nil})  # → "q=%D1%81%D1%87%D1%91%D1%82%207&tag=a&tag=b&page=2&debug="
url.parse_query("?q=a+b&tag=x&tag=y&flag")  # → {"q":"a b","tag":"x","flag":""}
```

- An array repeats the key; `nil` is an empty value; a nested dict is an error.
- When parsing, a repeated key gives the first value; `+` is a space.

## Encoding

```mzs
include url
url.encode("счёт 7")  # → "%D1%81%D1%87%D1%91%D1%82%207"
url.decode("%D1%81%D1%87%D1%91%D1%82%207")  # → "счёт 7"
url.encode("a+b")  # → "a%2Bb"
url.decode("a+b")  # → "a+b"
```

A link with parameters from variables:

```mzs
include url
city = "Нижний Новгород"
"https://example.com/weather?" + url.query({city: city, days: 3})  # → "https://example.com/weather?city=%D0%9D%D0%B8%D0%B6%D0%BD%D0%B8%D0%B9%20%D0%9D%D0%BE%D0%B2%D0%B3%D0%BE%D1%80%D0%BE%D0%B4&days=3"
```

## Errors

A typo in a key, a broken link, or a `%` without a code is an `argument` error.

```mzs
include url
try url.build({schema: "https"}) else (e) -> e["kind"]  # → "argument"
try url.decode("100%") else (e) -> e["kind"]  # → "argument"
```
