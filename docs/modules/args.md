# `args` — флаги командной строки

```mzs
include args
```

::: warning
В скриптах ботов недоступен: у скрипта бота нет командной строки.
:::

| Функция | Что делает |
|---|---|
| `args.parse(spec, opts = {})` | `$ARGV` → словарь: каждый флаг по ключу из `spec`, плюс `rest` — позиционные |
| `args.usage(spec, opts = {})` | текст справки, тот же, что печатает `--help` |

Всё после пути к скрипту — аргументы скрипта: `mzs resize.mzs --width 640 photo.png`.

## Описание флагов

Ключ — флаг (`dry_run` → `--dry-run`), значение — словарь или сразу значение по умолчанию.

| Ключ | Что значит |
|---|---|
| `default` | значение без флага; его тип задаёт преобразование |
| `help` | строка для справки |
| `short` | одна буква: `short: "q"` → `-q` |
| `required` | `true` — флаг обязателен |

| По умолчанию | В командной строке | Значение |
|---|---|---|
| `false` / `true` | `--force`, `--no-force` | `bool` |
| `int` | `--width 800`, `--width=800` | `int` |
| `float` | `--quality 0.5` | `float` |
| строка или `nil` | `--out x` | строка |
| `[]` | `--tag a --tag b` | массив строк |

| Опция | Что делает |
|---|---|
| `usage` | строка после `usage:` в справке |
| `min`, `max` | сколько позиционных аргументов допустимо |
| `argv` | разобрать этот массив вместо `$ARGV` |
| `exit` | `false` — бросать ошибку вместо выхода |

## Разобрать

```mzs
include args
spec = {
  width: {default: 800, help: "ширина в пикселях"},
  quality: {default: 0.85, short: "q"},
  force: {default: false, short: "f"},
  tag: [],
}
args.parse(spec)  # → {"width":800,"quality":0.85,"force":false,"tag":[],"rest":[]}
args.parse(spec, {argv: ["--width", "640", "-fq", "0.5", "--tag", "web", "--tag", "hero", "photo.png"]})  # → {"width":640,"quality":0.5,"force":true,"tag":["web","hero"],"rest":["photo.png"]}
args.parse({dry_run: true}, {argv: ["--no-dry-run"]})  # → {"dry_run":false,"rest":[]}
```

- Короткие bool склеиваются: `-fv`; последний может взять значение: `-fq 0.5`.
- `--` заканчивает флаги.
- Повтор флага — последнее значение, у массива — все.

## Справка

`-h` и `--help` есть всегда: печатают справку и завершают скрипт с кодом 0.

```mzs
include args
print(args.usage({width: {default: 800, help: "ширина в пикселях"}, force: {default: false, short: "f"}}, {usage: "resize [flags] <file>…"}))
```

```text
usage: resize [flags] <file>…

flags:
  -h, --help         show this help
      --width <int>  ширина в пикселях (default 800)
  -f, --force
```

## Ошибки

Неизвестный флаг, неверное значение, нехватка аргументов: сообщение и справка в stderr, выход с кодом 2.

```sh
$ mzs resize.mzs --widht 640 photo.png
resize: unknown flag --widht (did you mean --width?)
```

С `exit: false` — ошибка `argument` с `{flag, reason}` в `data`; так проверяют разбор в тестах.

```mzs
include args
spec = {width: 800, quality: 0.85}
try args.parse(spec, {argv: ["--quality", "fast"], exit: false}) else (e) -> e["data"]  # → {"flag":"--quality","reason":"bad_value"}
try args.parse(spec, {argv: ["--widht", "9"], exit: false}) else (e) -> e["data"]["reason"]  # → "unknown"
try args.parse(spec, {argv: [], exit: false, min: 1}) else (e) -> e["data"]["reason"]  # → "too_few"
```
