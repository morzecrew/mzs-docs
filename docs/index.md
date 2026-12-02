# Введение

mzs — небольшой встраиваемый скриптовый язык на Go. На нём пишут скрипты ботов в студии Morze, однострочники в терминале и программы, которые хост запускает в песочнице.

## Установка

Готовые сборки — на [странице релиза](https://github.com/morzecrew/mzs/releases/latest): один файл `mzs`, без зависимостей.

| Система | Архив |
|---|---|
| macOS, Apple Silicon | [mzs_0.2.0_darwin_arm64.tar.gz](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_darwin_arm64.tar.gz) |
| macOS, Intel | [mzs_0.2.0_darwin_amd64.tar.gz](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_darwin_amd64.tar.gz) |
| Linux x86-64 | [mzs_0.2.0_linux_amd64.tar.gz](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_linux_amd64.tar.gz) |
| Linux ARM64 | [mzs_0.2.0_linux_arm64.tar.gz](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_linux_arm64.tar.gz) |
| Windows x86-64 | [mzs_0.2.0_windows_amd64.zip](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_windows_amd64.zip) |
| Windows ARM64 | [mzs_0.2.0_windows_arm64.zip](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_windows_arm64.zip) |

**macOS и Linux** — подставьте свою систему из таблицы:

```sh
curl -L https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_darwin_arm64.tar.gz | tar xz
sudo mv mzs_0.2.0_darwin_arm64/mzs /usr/local/bin/
mzs --version
```

Скачали архив браузером на macOS — снимите карантин: `xattr -d com.apple.quarantine mzs`.

**Windows** (PowerShell):

```powershell
Invoke-WebRequest https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_windows_amd64.zip -OutFile mzs.zip
Expand-Archive mzs.zip .
.\mzs_0.2.0_windows_amd64\mzs.exe --version
```

Папку с `mzs.exe` добавьте в `PATH`, чтобы запускать просто `mzs`.

**Из исходников** — нужен Go 1.26:

```sh
git clone https://github.com/morzecrew/mzs
cd mzs && go build -o mzs ./cmd/mzs
./mzs --version
```

**Проверить архив** — суммы в [checksums.txt](https://github.com/morzecrew/mzs/releases/download/v0.2.0/checksums.txt):

```sh
curl -LO https://github.com/morzecrew/mzs/releases/download/v0.2.0/checksums.txt
shasum -a 256 -c checksums.txt --ignore-missing
```

Подсветка и подсказки в VS Code — [расширение mzs](https://github.com/morzecrew/mzs/tree/main/editors/vscode). Как запускать скрипты — [Командная строка](/guide/cli).

## Пять правил

**Всё — выражение.** Значение последнего выражения — результат скрипта, функции и замыкания. `return` не обязателен.

```mzs
fn grade(n) { if n >= 90 { "A" } else { "B" } }
grade(95)  # → "A"
```

**`{ … }` — замыкание, если это не словарь.** `{a: 1}` и `{}` — словари, остальное — блок кода.

```mzs
[1, 2, 3].map { it * 2 }  # → [2,4,6]
{a: 1}.keys  # → ["a"]
```

**`[ … ]` — всегда массив.** JSON вставляется в код как есть.

```mzs
order = {"id": 7, "items": [{"sku": "A1", "qty": 2}]}
order["items"][0]["qty"]  # → 2
```

**`x.f(y)` — это ровно `f(x, y)`.** Методов и функций нет отдельно: одно пространство имён, свои `fn` в нём тоже.

```mzs
fn shout(s) { s.upper + "!" }
"привет".shout  # → "ПРИВЕТ!"
len("мир") == "мир".len  # → true
```

**`match` вместо цепочки `else if`.**

```mzs
fn kind(x) {
  match x {
    0 -> "ноль"
    in 1..9 -> "цифра"
    else -> "много"
  }
}
[0, 5, 42].map { kind(it) }  # → ["ноль","цифра","много"]
```

## Первая программа

```mzs
text = "the quick brown fox jumps over the lazy dog the fox"
words = text.split(" ")
top = words.tally.array.max_by { it[1] }
println("слов: ${words.len}, чаще всех: ${top[0]} ×${top[1]}")
```

```text
слов: 11, чаще всех: the ×3
```

## Ключевые слова

`fn` `if` `else` `match` `while` `for` `in` `break` `next` `return` `try` `ensure` `include` `export` `true` `false` `nil`

`next` — это `continue`.

## Ссылки

- [Исходники mzs на GitHub](https://github.com/morzecrew/mzs)
- [Релизы и сборки](https://github.com/morzecrew/mzs/releases)
- [Что нового — CHANGELOG](https://github.com/morzecrew/mzs/blob/main/CHANGELOG.md)
- [Спецификация языка — SPEC.md](https://github.com/morzecrew/mzs/blob/main/SPEC.md)
- [Расширение для VS Code](https://github.com/morzecrew/mzs/tree/main/editors/vscode)
- [Исходники этого сайта](https://github.com/morzecrew/mzs-docs)
- [Студия Morze](https://studio.assistant.morze.tech) — боты со скриптами на mzs
