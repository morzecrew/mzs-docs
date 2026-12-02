# Свои модули

Модуль — обычный файл `.mzs`. Наружу видно только то, что помечено `export`.

## export

<!-- no-run -->
```mzs
# money.mzs
export currency = "RUB"

rate = 100  # не экспортируется

export fn from_rubles(r) { r * rate }

fn format(cents) { "${cents / rate}.${(cents % rate).str.rjust(2, "0")} ${currency}" }
export format
```

| Запись | Что экспортирует |
|---|---|
| `export x = 1` | переменную |
| `export fn f() { … }` | функцию |
| `export async fn f() { … }` | асинхронную функцию |
| `export record Money(…)` | [запись](./values#записи) |
| `export name` | уже объявленное имя |

Экспорт несуществующего имени — ошибка компиляции модуля.

## include … from

<!-- no-run -->
```mzs
# main.mzs
include money from "./money.mzs"

println(money.keys.json)
println(money.format(money.from_rubles(15)))
println(money.currency)
println(defined(money.rate))
```

```text
["currency","from_rubles","format"]
15.00 RUB
RUB
false
```

Модуль — словарь своих экспортов: `money.keys`, `money.has("format")`, `money["format"]` работают как у словаря. `money.f(x)` вызывает функцию модуля, `money["f"]` возвращает её саму.

Обращение к неэкспортированному имени — ошибка вида `name`:

<!-- no-run -->
```mzs
include money from "./money.mzs"
try money.rate else (e) -> e["message"]  # → "undefined member 'rate' in module 'money'"
```

## Записи из модуля

Конструктор вызывается через имя модуля; поля доступны как обычно.

<!-- no-check -->
```mzs
include money from "./money.mzs"  # в money.mzs: export record Money(amount, currency = "RUB")

m = money.Money(1500)
m.amount += 10
type(m)  # → "Money"
match m { money.Money {amount} -> "${amount} ₽"; else -> "?" }  # → "1510 ₽"
```

## Пути

| Путь | Где ищется |
|---|---|
| `"./cart.mzs"`, `"../shared/log.mzs"` | рядом с файлом, который подключает |
| `"money"` | библиотека: `money.mzs` или `money/main.mzs` в `$MZSPATH` |
| `"shop/cart"` | библиотека: `shop/cart.mzs` в `$MZSPATH` |

Абсолютные пути запрещены, и выйти за пределы своего каталога через `..` нельзя.

| Ошибка | Почему |
|---|---|
| `a library name carries no .mzs` | у библиотеки `.mzs` не пишется: `"money"` или `"./money.mzs"` |
| `no such library: looked for … in …` | библиотеки нет ни в одном каталоге `$MZSPATH` |
| `include cycle: a.mzs -> b.mzs -> a.mzs` | модули подключают друг друга по кругу |

## MZSPATH

Каталоги с библиотеками, через `:`. По умолчанию — `~/.mzs/lib`. Заданный `MZSPATH` заменяет путь по умолчанию, а не дополняет.

```sh
MZSPATH=/opt/team/mzs mzs report.mzs
MZSPATH=/opt/team/mzs:$HOME/.mzs/lib mzs report.mzs  # оба каталога, по порядку
MZSPATH=vendor mzs report.mzs  # относительно рабочего каталога
```

Выигрывает первый каталог, где нашлось имя.

## Как модуль выполняется

- Модуль выполняется один раз за запуск, даже если его подключают несколько файлов.
- У него свои локальные переменные, но общие [`$переменные`](./host-variables), время и лимиты.
- Тот же файл, запущенный напрямую, — обычная программа: `export` ничего не меняет.

## Встроенные модули

Без `from` — модуль из поставки: `include json`, `include tasks`, `include http`. Список — в разделе [Модули](/modules/json).

```mzs
include json
json.parse('{"a": [1, 2]}')["a"]  # → [1,2]
```
