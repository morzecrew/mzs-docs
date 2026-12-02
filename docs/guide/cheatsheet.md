# Шпаргалка

Каждая строка — готовое выражение, справа результат.

## Текст

```mzs
"  ОПЕРАТОР ".lower.trim == "оператор"  # → true
"Иван Петров".split.first  # → "Иван"
"ivan@x.ru".split("@")[1]  # → "x.ru"
"one,two".split(",").map { it.upper }.join(" ")  # → "ONE TWO"
"привет".len  # → 6
"привет".reverse  # → "тевирп"
"привет".capitalize  # → "Привет"
"вет" in "привет"  # → true
"/start".starts_with("/")  # → true
"Ivan".ljust(8, ".")  # → "Ivan...."
"длинный текст".truncate(8)  # → "длинный…"
"a\nb\n".lines  # → ["a","b"]
"%.2f ₽" % [3.14159]  # → "3.14 ₽"
"Straße".casefold == "STRASSE".casefold  # → true
```

Интерполяция — `${…}`:

```mzs
n = 3
"товаров: ${n}, сумма: ${n * 100}"  # → "товаров: 3, сумма: 300"
```

## Коллекции

```mzs
[1, 2, 3, 4].filter { it.even }  # → [2,4]
[1, 2, 3].map { it * 10 }  # → [10,20,30]
[1, 2, 3].sum  # → 6
[1, 2, 3].reduce(1) { (a, x) -> a * x }  # → 6
[3, 1, 2].sort  # → [1,2,3]
[3, 1, 2].sort { (a, b) -> b <=> a }  # → [3,2,1]
["bb", "a", "ccc"].sort_by { it.len }  # → ["a","bb","ccc"]
["bb", "a", "ccc"].max_by { it.len }  # → "ccc"
[1, 1, 2, 3, 3].uniq  # → [1,2,3]
"да,нет,да".split(",").tally  # → {"да":2,"нет":1}
[1, 2, 3, 4, 5].each_slice(2)  # → [[1,2],[3,4],[5]]
[1, 2].zip(["a", "b"])  # → [[1,"a"],[2,"b"]]
[1, [2, [3]]].flatten  # → [1,2,3]
[1, nil, 2].compact  # → [1,2]
[].first ?? "пусто"  # → "пусто"
(1..5).array  # → [1,2,3,4,5]
3.times.map { it * it }  # → [0,1,4]
(1..1_000_000_000).seq.filter { it % 7 == 0 }.take(3).array  # → [7,14,21]
```

## Словари

```mzs
{a: 1}.merge({b: 2})  # → {"a":1,"b":2}
{a: 1, b: 2}.keys  # → ["a","b"]
{a: 1}.get("z", 0)  # → 0
{a: {b: {c: 7}}}.dig("a", "b", "c")  # → 7
{a: 1, b: 2}.map { (k, v) -> "${k}=${v}" }.join("&")  # → "a=1&b=2"
{a: 1, b: 2}.filter { (_, v) -> v > 1 }  # → {"b":2}
{a: 1, b: 2, c: 3}.pick("a", "c")  # → {"a":1,"c":3}
[["a", 1], ["b", 2]].dict  # → {"a":1,"b":2}
[1, 2, 3, 4].group_by { it.even ? "чёт" : "нечет" }  # → {"нечет":[1,3],"чёт":[2,4]}
```

## JSON

```mzs
include json
json.parse('{"a": [1, 2]}').dig("a", 1)  # → 2
json.parse("[1, null, true]")  # → [1,null,true]
{a: 1, b: [2]}.json  # → "{\"a\":1,\"b\":[2]}"
try json.parse("{oops") else "битый JSON"  # → "битый JSON"
println(json.pretty({a: 1}))
```

```text
{
  "a": 1
}
```

## Числа

```mzs
7 / 2  # → 3
7.0 / 2  # → 3.5
7 % 3  # → 1
2 ** 10  # → 1024
1.256.round(2)  # → 1.26
2.5.round  # → 3
"42".int + 1  # → 43
"".int + 1200  # → 1200
"12abc".parse_int  # → nil
"3.5".float * 2  # → 7.0
255.str(16)  # → "ff"
[1, 2, 3, 4].mean  # → 2.5
5.clamp(1, 3)  # → 3
max(3, 7, 5)  # → 7
```

## Регулярки

```mzs
"Привет!" ~ /привет|hello/i  # → true
"привет".index(/вет/)  # → 3
"+7 (999) 123-45-67".replace(/\D/, "")  # → "79991234567"
"a1 b22 c333".matches(/\d+/)  # → ["1","22","333"]
"2026-08-13".captures(/(\d+)-(\d+)-(\d+)/)[1]  # → "2026"
"foo=1;bar=2".matches(/(\w+)=(\d)/).dict  # → {"foo":"1","bar":"2"}
"John Smith".replace(/(\w+) (\w+)/, '\2 \1')  # → "Smith John"
```

## Ветвление

```mzs
x = 7
x > 3 ? "да" : "нет"  # → "да"
nil ?? "по умолчанию"  # → "по умолчанию"
match x { in 1..5 -> "мало"; else -> "много" }  # → "много"
```

## Ошибки

```mzs
try raise("нельзя") else "поймано"  # → "поймано"
try raise("нельзя") else (e) -> e["message"]  # → "нельзя"
try raise("нет денег", "billing") else (e) -> e["kind"]  # → "billing"
try 1 / 0 else (e) -> e["kind"]  # → "zero-division"
try {a: 1}.fetch("b") else (e) -> e["kind"]  # → "key"
nil?.upper  # → nil
```
