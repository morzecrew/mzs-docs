# Деструктуризация

Одно правило в трёх местах: присваивание, ветка `match` и заголовок `for`.

## Массивы

```mzs
a, b = [1, 2]
[a, b]  # → [1,2]

user, host = "ivan@example.ru".split("@")
host  # → "example.ru"

first, [second, third] = [1, [2, 3]]
third  # → 3

lo, hi = 1..2
hi  # → 2
```

Обмен значений без временной переменной:

```mzs
a = 1
b = 2
a, b = [b, a]
[a, b]  # → [2,1]
```

## Остаток: `*rest`

`*имя` забирает всё, что не взяли остальные, в новый массив (возможно, пустой).

```mzs
head, *tail = [1, 2, 3]
tail  # → [2,3]

*init, last = [1, 2, 3]
init  # → [1,2]

a, *mid, z = 1..5
mid  # → [2,3,4]

h, *t = [1]
t  # → []
```

## Длина должна совпадать

Лишние и недостающие значения — ошибка, а не тихий `nil`:

<!-- error -->
```mzs
a, b = [1, 2, 3]
```

```text
index: destructuring expects 2 values, got 3
```

| Запись | Ошибка |
|---|---|
| `a, b = [1]` | `destructuring expects 2 values, got 1` |
| `a, *m, z = [1]` | `destructuring expects at least 2 values, got 1` |
| `a, b = "ab"` | `cannot destructure string: the right side must be an array` |
| `a, b = {x: 1}` | `cannot destructure dict: the right side must be an array` |

## Словари

`{…}` слева разбирает словарь по ключам. `{name}` — сокращение для `{name: name}`.

```mzs
user = {name: "Аня", age: 30, city: "Рига"}

{name, age: years} = user
[name, years]  # → ["Аня",30]

{name, **rest} = user
rest  # → {"age":30,"city":"Рига"}

{data: {reason}} = {data: {reason: "брак"}}
reason  # → "брак"

{"content-type": ct} = {"content-type": "text/csv"}
ct  # → "text/csv"
```

Шаблон открытый: лишние ключи пропускаются. Названный ключ обязан быть:

<!-- error -->
```mzs
{phone} = {name: "Аня"}
```

```text
key: destructuring: key not found: "phone"
```

Массив и словарь можно смешивать:

```mzs
[id, {name}] = [7, {name: "Аня"}]
"${id}: ${name}"  # → "7: Аня"
```

## Куда можно присвоить

Цель — имя, `$переменная`, индекс, поле записи или вложенный шаблон.

```mzs
d = {row: 0, col: 0}
d["row"], d["col"] = [12, 4]
d  # → {"row":12,"col":4}

record Point(x, y)
p = Point(0, 0)
p.x, p.y = [3, 4]
p  # → {"x":3,"y":4}
```

## В match

В `match` несовпадение — переход к следующей ветке, а не ошибка. `*` без имени пропускает элементы.

```mzs
match [3, 1, 2] { [first, *] -> first; else -> nil }  # → 3
match [] { [first, *] -> first; else -> "пусто" }  # → "пусто"
match 1 { [a, b] -> "пара"; else -> "не пара" }  # → "не пара"
ev = {user: {name: "Аня"}}
match ev { {user: {name}} -> name; else -> "?" }  # → "Аня"
```

Имя в шаблоне всегда связывает новую переменную. Сравнить со значением переменной — в скобках:

```mzs
limit = 10
row = {n: 10}
match row { {n: (limit)} -> "ровно лимит"; else -> "нет" }  # → "ровно лимит"
```

Подробнее о шаблонах — [match](./control-flow#match).

## В for

```mzs
for k, v in {a: 1, b: 2} { println("${k}=${v}") }
for [id, title] in [[1, "чай"], [2, "кофе"]] { println("${id}: ${title}") }
for {name, age} in [{name: "Аня", age: 30}] { println("${name}, ${age}") }
```

```text
a=1
b=2
1: чай
2: кофе
Аня, 30
```

## Как выражение

`a, b = …` — оператор. Форма в скобках `[a, b] = …` — выражение со значением правой части:

```mzs
x = ([a, b] = [1, 2])
x  # → [1,2]
```
