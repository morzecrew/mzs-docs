# `io` — файлы, stdin, окружение

```mzs
include io
```

::: warning
В скриптах ботов недоступен: там нет ни файлов, ни переменных окружения.
:::

В терминале `io` есть всегда; `mzs --no-io` его убирает, `--read-only` запрещает запись.

| Функция | Что делает |
|---|---|
| `io.read(path)` | файл целиком, строкой |
| `io.write(path, s)` | записать (создать или перезаписать) → число байт |
| `io.append(path, s)` | дописать в конец (создать, если нет) → число байт |
| `io.exists(path)` | есть ли такое имя |
| `io.stat(path)` | `{size, dir}` или `nil` |
| `io.ls(dir = ".")` | имена в папке, по алфавиту |
| `io.walk(dir = ".")` | все пути под папкой, лениво; папки — с `/` на конце |
| `io.mkdir(path)` | создать папку вместе с родителями |
| `io.mv(from, to)` | переименовать |
| `io.rm(path)` | удалить одно имя (файл или пустую папку) → было ли |
| `io.stdin` | весь stdin строкой |
| `io.lines` | stdin по строкам, лениво (seq) |
| `io.env(name, default = nil)` | переменная окружения; пустая — тоже `default` |

`write` и `append` считают байты, а не символы. Открытых файлов (`io.open`) нет — только строки целиком.

## Файлы

```mzs
include io
io.write("notes.txt", "café\nbar\n")  # → 10
io.append("notes.txt", "baz\n")  # → 4
io.read("notes.txt").lines  # → ["café","bar","baz"]
io.exists("notes.txt")  # → true
io.stat("notes.txt")  # → {"size":14,"dir":false}
io.ls.filter { it.ends_with(".txt") }  # → ["notes.txt"]
```

JSON с диска и обратно:

```mzs
include io
include json
io.write("config.json", {port: 8080, debug: false}.json)
cfg = json.parse(io.read("config.json"))
cfg["port"]  # → 8080
```

## Папки

```mzs
include io
include path
io.mkdir("src/lib")
io.write("src/a.mzs", "1")
io.write("src/lib/b.mzs", "2")
io.write("src/lib/c.txt", "3")
io.walk("src").array  # → ["src/a.mzs","src/lib/","src/lib/b.mzs","src/lib/c.txt"]
io.walk("src").filter { path.match("**/*.mzs", it) }.array  # → ["src/a.mzs","src/lib/b.mzs"]
io.mv("src/lib/c.txt", "src/c.txt")
io.ls("src")  # → ["a.mzs","c.txt","lib"]
[io.rm("src/c.txt"), io.rm("src/c.txt")]  # → [true,false]
```

`rm` не рекурсивный. Дерево удаляют обходом с конца:

```mzs
include io
io.mkdir("out/2026")
io.write("out/2026/a.txt", "x")
for p in io.walk("out").array.reverse { io.rm(p) }
io.rm("out")  # → true
io.exists("out")  # → false
```

## stdin

```mzs
include io
println(io.lines.count { it.has("ERROR") })
```

```sh
mzs errors.mzs < app.log
```

- `io.stdin` — весь ввод строкой, читается один раз и запоминается.
- `io.lines` — по строке, без ограничения на размер файла. Пройти можно один раз; нужно дважды — `.array`.
- Без ввода `io.stdin` — `""`, `io.lines` пуст.

```sh
printf 'one\ntwo\n' | mzs -e 'include io; io.lines.map { it.upper }.array'
```

## Окружение

```mzs
include io
io.env("MZS_MODE", "dev")  # → "dev"
io.env("MZS_MISSING")  # → nil
```

## Ошибки

Всё, в чём отказал диск, — ошибка `io` с именем файла. Отсутствие — не ошибка для `exists` и `stat`.

```mzs
include io
try io.read("gone.txt") else (e) -> e["message"]  # → "io.read \"gone.txt\": open gone.txt: no such file or directory"
try io.read("gone.txt") else "(по умолчанию)"  # → "(по умолчанию)"
io.exists("gone.txt")  # → false
```
