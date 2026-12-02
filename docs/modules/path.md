# `path` — имена файлов

```mzs
include path
```

::: info
Доступен в скриптах ботов.
:::

Всё лексически: модуль не смотрит на диск, разделитель всегда `/`.

| Функция | Что делает |
|---|---|
| `path.join(a, b, …)` | склеить через `/` и почистить; пустые части пропускаются |
| `path.dir(p)` | всё до последнего элемента; `"."`, если нет |
| `path.base(p)` | последний элемент |
| `path.ext(p)` | расширение с точкой; `""` у `.gitignore` |
| `path.stem(p)` | имя без расширения |
| `path.clean(p)` | убрать `.`, `..` и двойные `/` |
| `path.split(p)` | массив элементов |
| `path.rel(p, base)` | `p` относительно `base`; `nil`, если так не выразить |
| `path.is_abs(p)` | начинается ли с `/` |
| `path.match(pattern, name)` | glob: `*`, `?`, `[a-c]`, `**` — любые папки |

## Склеить

`"in/" + name` даёт `in//x` или `inx`; `join` — нет.

```mzs
include path
path.join("in", "report.json")  # → "in/report.json"
path.join("a/", "/b", "", "c")  # → "a/b/c"
path.join("in", "../out", "x.json")  # → "out/x.json"
```

## Разобрать

```mzs
include path
p = "data/2026/report.tar.gz"
path.dir(p)  # → "data/2026"
path.base(p)  # → "report.tar.gz"
path.stem(p)  # → "report.tar"
path.ext(p)  # → ".gz"
path.split("/usr/local/bin")  # → ["/","usr","local","bin"]
path.ext(".gitignore")  # → ""
path.base("a/b/")  # → "b"
```

Сменить расширение:

```mzs
include path
fn with_ext(p, e) { path.join(path.dir(p), path.stem(p) + e) }
with_ext("in/report.csv", ".json")  # → "in/report.json"
```

## Почистить и сравнить

```mzs
include path
path.clean("a//b/./c/..")  # → "a/b"
path.clean("/../x")  # → "/x"
path.rel("a/b/c", "a")  # → "b/c"
path.rel("a", "a/b/c")  # → "../.."
path.rel("/etc", "a")  # → nil
path.is_abs("/etc")  # → true
```

## Шаблоны

`*` и `?` — внутри одного элемента, `**` — через любое число папок.

```mzs
include path
path.match("*.mzs", "a.mzs")  # → true
path.match("*.mzs", "src/a.mzs")  # → false
path.match("**/*.mzs", "src/a.mzs")  # → true
path.match("src/**/test_*.mzs", "src/test_a.mzs")  # → true
path.match("[a-c]?.txt", "b1.txt")  # → true
```

Поиск файлов по шаблону — `io.walk` + `path.match`, см. [`io`](./io.md).
