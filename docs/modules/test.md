# `test` — тесты

```mzs
include test
```

::: warning
В скриптах ботов недоступен. Тесты запускают в терминале: `mzs test`.
:::

| Функция | Что делает |
|---|---|
| `test.case(name) { … }` | выполнить блок как именованный тест → прошёл ли |
| `test.eq(actual, expected)` | ошибка, если не равны; в сообщении — оба значения |
| `test.ne(actual, other)` | ошибка, если равны |
| `test.near(actual, expected, eps = 1e-9)` | ошибка, если числа дальше `eps` друг от друга |
| `test.raises(kind = nil) { … }` | ошибка, если блок не упал (с ошибкой вида `kind`) → словарь ошибки |
| `test.skip(reason)` | пропустить тест; вне теста — остаток файла |
| `test.group(name) { … }` | дать тестам внутри общий префикс `name › …` |

Упавший тест не останавливает файл, в отличие от `assert`.

## Тесты

```mzs
include test
test.case("суммы") { test.eq([1, 2, 3].sum, 6) }  # → true
test.case("регистр") { test.eq("Да".lower, "нет") }  # → false
test.case("после падения") { assert(true) }  # → true
```

```sh
mzs test demo_test.mzs
```

```text
demo_test.mzs
ok   суммы
FAIL регистр
     expected "нет", got "да" (demo_test.mzs:3:29)
ok   после падения

1 file, 3 cases, 1 failed  (1ms)
```

Порядок аргументов: сначала полученное, потом ожидаемое. Равенство — обычное `==`: `test.eq(1, 1.0)` проходит.

## Ошибки, дроби, пропуски

```mzs
include test
include json
test.case("кривой JSON") {
  e = test.raises("json") { json.parse("{") }
  test.ne(e["message"], "")
}
test.case("сумма дробей") { test.near(0.1 + 0.2, 0.3) }
test.case("потом") { test.skip("не готово") }
```

```text
ok   кривой JSON
ok   сумма дробей
skip потом  (не готово)
```

`test.raises` возвращает тот же словарь, что получает `try … else (e)`: `message`, `kind`, `data`.

## Группы

```mzs
include test
test.group("округление") {
  test.case("вверх") { test.eq(2.5.round, 3) }
  test.case("вниз") { test.eq(2.4.round, 2) }
}
```

```text
ok   округление › вверх
ok   округление › вниз
```

Хуков setup/teardown нет: общая подготовка — функция, уборка — `ensure`.

## Файл тестов

Имя — `*_test.mzs`, проверяемый код подключается как модуль.

<!-- no-run -->
```mzs
# money_test.mzs
include test
include decimal
include money from "./money.mzs"

test.case("сумма точная") {
  test.eq(money.total([decimal.of("10.10"), decimal.of("20.20")]), decimal.of("30.30"))
}
```

```sh
mzs test                      # все *_test.mzs в папке и глубже
mzs test money_test.mzs       # один файл
mzs test --filter округление  # только подходящие имена
mzs test --now 2026-03-05T12:00:00Z   # часы стоят — для логики с датами
```

```text
money_test.mzs
ok   сумма точная

1 file, 1 case, 0 failed  (1ms)
```

- Код выхода: 0 — всё прошло (пропуски не считаются), 1 — что-то упало.
- Каждый файл — отдельный запуск со своими глобальными и лимитами.
- Вывод прошедшего теста скрыт, упавшего — печатается; `-v` — всё.
- Флаги: `--fail-fast`, `--json`, `--cover`, `--time`, `--rand`.
