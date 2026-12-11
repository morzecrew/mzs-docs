# The Script block

A scenario block in the Morze studio builder with mzs code inside: the Script block («Скрипт»). Each time the dialogue reaches the block, the script runs top to bottom and leaves by one of its exits.

```mzs
include bot
bot.say("Hello, ${bot.get("name")}!")
```

```text
Hello, Anna!
```

Under the examples of this section is what the visitor sees: a message, `📎` a file, `[buttons]`, `✎` an edit, `✕` a delete.

## What the script gets

| Name | What it is |
|---|---|
| `$message` | what the visitor has just written (a string, may be `""`) |
| `$client` | the channel: `"web"`, `"telegram"`, `"cron"` (scheduled) |
| `$telegram` | who is writing on Telegram — a dict; `nil` in other channels (below) |
| `bot.get("name")` | a dialogue variable — a string or `nil` |

```mzs
include bot
$message  # → "Hello! Where is my order 10452?"
$client  # → "web"
bot.get("city")  # → "Kazan"
bot.get("nope")  # → nil
```

In a Telegram dialogue `$telegram` is the visitor as Telegram knows them. Ids are numbers, `is_premium` is `true`/`false`, the rest are strings (`""` when Telegram sent none). In the widget and on a schedule `$telegram == nil`.

| Field | What it is |
|---|---|
| `user_id` | the user's Telegram id |
| `chat_id` | the id of the chat with the bot (in a private chat, the same as `user_id`) — what the «Telegram» block takes |
| `username` | the username without `@` |
| `first_name`, `last_name`, `full_name` | first name, last name and both together |
| `language_code` | the app's language: `"ru"`, `"en"`… |
| `is_premium` | whether they have Telegram Premium |

```mzs
include bot
if $telegram {
  bot.set("name", $telegram["first_name"])
  bot.say("Hello, ${$telegram["first_name"]}!")  # → "Hello, Ivan!"
}
```

There are no other `$` variables: `$name` in code is `nil`. Scenario variables are read only with `bot.get` — see [Bot data](./data).

## Exits

| Exit | When |
|---|---|
| «дальше» (next) | by default, or `bot.exit("next")` |
| a custom exit | `bot.exit("name")` — the name of a block exit |
| «ошибка» (error) | `bot.exit("error")`, `raise`, a runtime error, a limit |

`bot.exit` only picks the exit — the script goes on, and the last call wins. To stop the script: `exit()` or a top-level `return`.

```mzs
include bot
total = bot.get("price").int * bot.get("qty").int
if total >= 5000 {
  bot.exit("vip")
  exit()
}
bot.say("Total: ${total} ₽")
```

```text
Total: 3000 ₽
```

An unknown exit name is an error. A block has up to 10 custom exits; `next` and `error` are always there.

### «Ошибка» and `$script_error`

A failed script leaves by «ошибка» (error), with the error text (up to 1000 bytes) in the dialogue variable `$script_error`. Whatever `bot.say` and `bot.set` did before the failure stays.

<!-- error -->
```mzs
include bot
id = $message.captures(/(\d+)/)?.dig(1)
raise("no order number") if id == nil
bot.say("Looking up order ${id}…")
raise("order ${id} not found")
```

```text
raise: order 10452 not found
```

`try` catches an error — then the block doesn't leave by «ошибка»: `x = try risky() else fallback`.

## Waiting for an answer

`bot.wait()` stops the script; the block waits for the visitor's next message and runs the script again, with the answer in `$message`. See [Dialogue and buttons](./dialog).

## What is available

| Module | For |
|---|---|
| `bot` | messages, buttons, variables, exits, `bot.http` |
| `llm` | the platform's language model — [The language model](./llm) |
| `json`, `url`, `csv` | data formats |
| `time`, `date` | time; the clock is in UTC |
| `math`, `decimal` | calculations, money |
| `crypto` | hashes, hmac, base64 |
| `path` | path parsing |
| `tasks` | `tasks.all`, `tasks.race` for `async fn` |

Each one comes with `include`: `include json`, then `json.parse(s)`.

Not available: the `http` module (use [`bot.http`](./http) instead) and `io`, `rand`, `uuid`, `shuffle`, `sample`, `crypto.random`. `println` output shows only in the studio's trial run, never to the visitor.

### The bot's files

A bot's scripts are files (`Survey.mzs`, `lib/utils.mzs`). The block runs one file, which includes others as modules:

<!-- no-run -->
```mzs
include bot
include money from "lib/money"
bot.say("Total: ${money.rub(bot.get("price").int)}")
```

A path is relative to the file's folder (`"utils"`, `"../lib/x"`) or to the root (`"/lib/x"`); `.mzs` may be left out. A module exports with `export fn` and writes `include bot` itself if it needs it.

## Scheduled scripts

The same block with a schedule (cron, 5 fields, a time zone) runs by itself, with no visitor: `$client == "cron"`, `$message == ""`, `$telegram == nil`.

| Allowed | Not allowed (an error, exit «ошибка») |
|---|---|
| `bot.http`, `llm.ask` | `bot.say`, `bot.file` |
| `bot.store_*` — bot variables | `bot.edit`, `bot.delete` |
| `bot.get`, `bot.set` — live only in this run | `bot.buttons`, `bot.wait` |
| `bot.exit` — e.g. to a Telegram block («Telegram») | |

```mzs
include bot
include json
r = bot.http({url: "https://api.example.com/rates?base=USD"})
raise("no rate: ${r["status"]}") if !r["ok"]
rate = json.parse(r["body"]).dig("rates", "RUB")
bot.store_set("usd_rate", rate)
bot.store_get("usd_rate")  # → "92.5"
```

Up to 5 scheduled blocks per bot, firing at most once every 5 minutes.
