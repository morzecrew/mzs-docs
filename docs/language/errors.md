# Ошибки

## try … else

`try` — выражение: при ошибке его значение заменяет `else`.

```mzs
try (1 + "два") else "запасной"  # → "запасной"
n = try (10 / 0) else 0
n  # → 0
```

Несколько операторов — в фигурных скобках:

```mzs
price = try {
  s = "  42 ".trim
  raise("не число") if !(s ~ /^\d+$/)
  s.int
} else {
  0
}
price  # → 42
```

## Словарь ошибки

`else (e) -> …` или `else (e) { … }` связывает словарь ошибки.

```mzs
try (1 + "два") else (e) -> e["kind"]  # → "type"
try (1 + "два") else (e) -> e["message"]  # → "cannot add string to int"
try (1 + "два") else (e) -> e["line"]  # → 3
try (1 + "два") else (e) { e.keys }  # → ["message","kind","file","line","col","stack"]
```

| Ключ | Что в нём |
|---|---|
| `message` | текст ошибки |
| `kind` | вид ошибки (см. ниже) |
| `file`, `line`, `col` | где она возникла |
| `stack` | откуда пришли вызовы: `[{fn, file, line, col}, …]`, ближний первым |
| `data` | данные, переданные в `raise` (только если были) |

```mzs
fn inner() { raise("бум") }
fn outer() { inner() }
try outer() else (e) { e["stack"].map { "${it["fn"]}:${it["line"]}" } }  # → ["inner:2","outer:3"]
```

## raise

`raise(сообщение)` — ошибка вида `raise`. Второй аргумент задаёт свой вид.

```mzs
try raise("нет на складе") else (e) -> [e["kind"], e["message"]]  # → ["raise","нет на складе"]
try raise("нет такого заказа", "user") else (e) -> e["kind"]  # → "user"
```

Словарь с ключами `message`, `kind`, `data` — ошибка с данными:

```mzs
fn charge(sum) {
  raise({message: "мало денег", kind: "billing", data: {short_by: 30}})
}
try charge(100) else (e) -> "не хватает ${e["data"]["short_by"]}"  # → "не хватает 30"
```

Виды `syntax`, `limit`, `exit`, `internal` скрипту недоступны.

Необработанная ошибка завершает скрипт:

<!-- error -->
```mzs
raise("нет на складе")
```

```text
raise: нет на складе
```

## Обработка по виду

Чужую ошибку передайте дальше через `raise(e)` — место и стек сохранятся.

```mzs
fn attempt(f) {
  try f() else (e) {
    match e["kind"] {
      "user" -> "отказ: ${e["message"]}"
      "zero-division" -> "деление на ноль"
      else -> raise(e)
    }
  }
}
attempt { raise("плохой ввод", "user") }  # → "отказ: плохой ввод"
attempt { 1 / 0 }  # → "деление на ноль"
try attempt { nil.upper } else (e) -> e["kind"]  # → "name"
```

## assert

```mzs
try assert(1 == 2) else (e) -> e["message"]  # → "assertion failed"
try assert(false, "пусто") else (e) -> e["message"]  # → "пусто"
assert(true)  # → nil
```

`assert` — обычный `raise` вида `raise`, он никогда не отключается.

## ensure

`ensure { … }` выполняется при любом выходе из `try`: успех, ошибка, `return`, `break`. Его значение отбрасывается.

```mzs
log = []
r = try {
  log.push("работа")
  1 / 0
} else {
  "ошибка"
} ensure {
  log.push("уборка")
}
r  # → "ошибка"
log  # → ["работа","уборка"]
```

Без `else` ошибка не ловится: `ensure` отрабатывает, и ошибка идёт дальше.

<!-- error -->
```mzs
try { raise("x") } ensure { println("уборка") }
```

```text
raise: x
```

## Виды ошибок

| `kind` | Когда |
|---|---|
| `name` | нет такой переменной, функции, метода |
| `type` | значение не того типа |
| `argument` | не то число или вид аргументов |
| `index` | индекс вне диапазона, длина при деструктуризации |
| `key` | нет ключа — `fetch`, деструктуризация словаря |
| `zero-division` | целое деление на ноль |
| `regex` | регулярное выражение не компилируется |
| `json` | `json.parse` с плохим вводом |
| `http`, `io` | сеть и файлы |
| `timeout`, `canceled` | `t.timeout`, `t.cancel` у [задач](./async) |
| `raise` | `raise` и `assert` без своего вида |
| `limit` | время, шаги, глубина, размер — **не ловится** |

```mzs
try (7 / 0) else (e) -> e["kind"]  # → "zero-division"
try ({a: 1}.fetch("b")) else (e) -> e["kind"]  # → "key"
try ([1, 2].insert(9, 3)) else (e) -> e["kind"]  # → "index"
7.0 / 0  # → Infinity
```

## Что try не ловит

Лимиты (время выполнения, бюджет шагов, глубина рекурсии, размер коллекции) и `exit(code)` завершают скрипт мимо `try`, и `ensure` после них не выполняется. Ошибки компиляции тоже не ловятся — программа не запускается.

<!-- error -->
```mzs
try ((1..1e9).array) else "поймано"
```

```text
limit: collection too large
```

## Без исключений

Отсутствующее значение обычно проще обойти, чем ловить:

```mzs
cfg = {http: {port: 8080}}
cfg.dig("http", "host") ?? "0.0.0.0"  # → "0.0.0.0"
cfg["proxy"]?.len  # → nil
"abc".int  # → 0
try cfg.fetch("proxy") else "нет"  # → "нет"
```
