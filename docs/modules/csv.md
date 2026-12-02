# `csv` — таблицы CSV

```mzs
include csv
```

::: info
Доступен в скриптах ботов. Файлов там нет — CSV приходит строкой, например в ответе `bot.http`.
:::

| Функция | Что делает |
|---|---|
| `csv.parse(s, opts)` | текст → массив записей (массивы или словари) |
| `csv.rows(src, opts)` | то же лениво, по одной записи; `src` — seq строк, массив или строка |
| `csv.str(rows, opts)` | записи → текст, каждая строка с `"\n"` |
| `csv.line(row, opts)` | одна запись → строка без `"\n"` |

| Опция | По умолчанию | Что делает |
|---|---|---|
| `sep` | `","` | разделитель: `";"`, `"\t"` |
| `header` | `false` | первая строка — имена полей; или массив имён |
| `strict` | `true` | у всех записей одинаковое число полей |
| `trim` | `false` | убрать пробелы вокруг полей без кавычек |
| `comment` | `nil` | пропускать строки, начинающиеся с этого символа |

`s.split(",")` — не разбор CSV: ломается на кавычках и запятых внутри полей.

## Читать

```mzs
include csv
csv.parse("id,name\n1,Ann\n")  # → [["id","name"],["1","Ann"]]
csv.parse("id,name\n1,Ann\n", {header: true})  # → [{"id":"1","name":"Ann"}]
csv.parse("1,Ann\n2,Bo", {header: ["id", "name"]})  # → [{"id":"1","name":"Ann"},{"id":"2","name":"Bo"}]
csv.parse('a;"b;c";"say ""hi"""', {sep: ";"})  # → [["a","b;c","say \"hi\""]]
```

Все значения — строки, числа переводите сами:

```mzs
include csv
orders = csv.parse("qty,price\n2,1500\n1,3200", {header: true})
orders.sum { it["qty"].int * it["price"].int }  # → 6200
```

Неровные строки и комментарии:

```mzs
include csv
csv.parse("a,b\n1", {strict: false})  # → [["a","b"],["1",null]]
csv.parse("# выгрузка\na,b", {comment: "#"})  # → [["a","b"]]
csv.parse(" a , b ", {trim: true})  # → [["a","b"]]
```

## Читать по одной записи

`csv.rows` не держит весь файл в памяти.

```mzs
include csv
csv.rows("name,paid\nAnn,yes\nBo,no\nCy,yes", {header: true}).filter { it["paid"] == "yes" }.count  # → 2
```

В терминале — построчно из stdin:

<!-- no-run -->
```mzs
include io
include csv
paid = csv.rows(io.lines, {header: true}).filter { it["paid"] == "yes" }.count
```

```sh
mzs paid.mzs < orders.csv
```

## Писать

У словарей заголовок берётся из ключей первой записи. Кавычки ставятся только где нужно.

```mzs
include csv
print(csv.str([{id: 1, who: "Petrov, Ivan"}, {id: 2, who: "Ann"}]))
print(csv.str([[1, 2], [3, 4]], {sep: ";"}))
```

```text
id,who
1,"Petrov, Ivan"
2,Ann
1;2
3;4
```

```mzs
include csv
println(csv.line(["a", "b,c", nil, 3]))
```

```text
a,"b,c",,3
```

`nil` — пустое поле. Ключ, которого нет в `header`, — ошибка: данные не теряются молча.

## Ошибки

Кривой ввод — ошибка `csv` с номером строки и колонки в `e["data"]`.

```mzs
include csv
try csv.parse("a,b\n\"unclosed") else (e) -> [e["kind"], e["data"]]  # → ["csv",{"line":2,"col":1}]
try csv.parse("a,b\n1") else (e) -> e["kind"]  # → "csv"
try csv.parse("a;b", {sepp: ";"}) else (e) -> e["kind"]  # → "argument"
```
