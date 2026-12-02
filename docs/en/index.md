# Introduction

mzs is a small embeddable scripting language written in Go. It is used for bot scripts in the Morze studio, one-liners in the terminal, and programs a host runs in a sandbox.

## Install

Prebuilt binaries are on the [release page](https://github.com/morzecrew/mzs/releases/latest): one `mzs` file, no dependencies.

| System | Archive |
|---|---|
| macOS, Apple Silicon | [mzs_0.2.0_darwin_arm64.tar.gz](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_darwin_arm64.tar.gz) |
| macOS, Intel | [mzs_0.2.0_darwin_amd64.tar.gz](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_darwin_amd64.tar.gz) |
| Linux x86-64 | [mzs_0.2.0_linux_amd64.tar.gz](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_linux_amd64.tar.gz) |
| Linux ARM64 | [mzs_0.2.0_linux_arm64.tar.gz](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_linux_arm64.tar.gz) |
| Windows x86-64 | [mzs_0.2.0_windows_amd64.zip](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_windows_amd64.zip) |
| Windows ARM64 | [mzs_0.2.0_windows_arm64.zip](https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_windows_arm64.zip) |

**macOS and Linux**: put your system from the table in:

```sh
curl -L https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_darwin_arm64.tar.gz | tar xz
sudo mv mzs_0.2.0_darwin_arm64/mzs /usr/local/bin/
mzs --version
```

Downloaded the archive with a browser on macOS? Lift the quarantine: `xattr -d com.apple.quarantine mzs`.

**Windows** (PowerShell):

```powershell
Invoke-WebRequest https://github.com/morzecrew/mzs/releases/download/v0.2.0/mzs_0.2.0_windows_amd64.zip -OutFile mzs.zip
Expand-Archive mzs.zip .
.\mzs_0.2.0_windows_amd64\mzs.exe --version
```

Add the folder with `mzs.exe` to `PATH` to run it as just `mzs`.

**From source** — needs Go 1.26:

```sh
git clone https://github.com/morzecrew/mzs
cd mzs && go build -o mzs ./cmd/mzs
./mzs --version
```

**Verify an archive** — the sums are in [checksums.txt](https://github.com/morzecrew/mzs/releases/download/v0.2.0/checksums.txt):

```sh
curl -LO https://github.com/morzecrew/mzs/releases/download/v0.2.0/checksums.txt
shasum -a 256 -c checksums.txt --ignore-missing
```

Highlighting and completion in VS Code: the [mzs extension](https://github.com/morzecrew/mzs/tree/main/editors/vscode). How to run scripts: [Command line](/en/guide/cli).

## Five rules

**Everything is an expression.** The value of the last expression is the result of a script, a function, a closure. `return` is optional.

```mzs
fn grade(n) { if n >= 90 { "A" } else { "B" } }
grade(95)  # → "A"
```

**`{ … }` is a closure unless it is a dict.** `{a: 1}` and `{}` are dicts, anything else is a block of code.

```mzs
[1, 2, 3].map { it * 2 }  # → [2,4,6]
{a: 1}.keys  # → ["a"]
```

**`[ … ]` is always an array.** JSON pastes into code as is.

```mzs
order = {"id": 7, "items": [{"sku": "A1", "qty": 2}]}
order["items"][0]["qty"]  # → 2
```

**`x.f(y)` is exactly `f(x, y)`.** There are no separate methods and functions: one namespace, your own `fn` included.

```mzs
fn shout(s) { s.upper + "!" }
"hello".shout  # → "HELLO!"
len("world") == "world".len  # → true
```

**`match` instead of an `else if` chain.**

```mzs
fn kind(x) {
  match x {
    0 -> "zero"
    in 1..9 -> "digit"
    else -> "many"
  }
}
[0, 5, 42].map { kind(it) }  # → ["zero","digit","many"]
```

## First program

```mzs
text = "the quick brown fox jumps over the lazy dog the fox"
words = text.split(" ")
top = words.tally.array.max_by { it[1] }
println("words: ${words.len}, most frequent: ${top[0]} ×${top[1]}")
```

```text
words: 11, most frequent: the ×3
```

## Keywords

`fn` `if` `else` `match` `while` `for` `in` `break` `next` `return` `try` `ensure` `include` `export` `true` `false` `nil`

`next` is `continue`.

## Links

- [mzs source on GitHub](https://github.com/morzecrew/mzs)
- [Releases and builds](https://github.com/morzecrew/mzs/releases)
- [What's new — CHANGELOG](https://github.com/morzecrew/mzs/blob/main/CHANGELOG.md)
- [The language specification — SPEC.md](https://github.com/morzecrew/mzs/blob/main/SPEC.md)
- [VS Code extension](https://github.com/morzecrew/mzs/tree/main/editors/vscode)
- [This site's source](https://github.com/morzecrew/mzs-docs)
- [Morze studio](https://studio.assistant.morze.tech) — bots scripted in mzs
