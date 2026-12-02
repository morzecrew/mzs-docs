# `crypto` — хеши, подписи, base64

```mzs
include crypto
```

::: info
Доступен в скриптах ботов, кроме `crypto.random`.
:::

| Функция | Что делает |
|---|---|
| `crypto.sha256(s)` | SHA-256, hex |
| `crypto.sha512(s)`, `crypto.sha384(s)` | SHA-512, SHA-384, hex |
| `crypto.sha1(s)`, `crypto.md5(s)` | SHA-1, MD5, hex — для старых протоколов |
| `crypto.hmac(key, msg)` | HMAC-SHA256, hex |
| `crypto.hmac(key, msg, alg)` | HMAC на `"sha512"`, `"sha384"`, `"sha1"`, `"md5"` |
| `crypto.crc32(s)` | контрольная сумма CRC-32, `int` |
| `crypto.equal(a, b)` | сравнение строк за постоянное время |
| `crypto.hex(s)`, `crypto.unhex(s)` | байты → hex и обратно |
| `crypto.base64(s)` | base64 |
| `crypto.base64(s, "url")` | base64url без `=` (JWT, ссылки) |
| `crypto.unbase64(s)` | из base64 любого вида, с `=` или без |
| `crypto.random(n)` | `n` криптостойких случайных байт, hex; в CLI — с флагом `--rand` |

Всё работает с байтами строки (UTF-8), а не с символами.

## Хеши

```mzs
include crypto
crypto.sha256("привет")  # → "e58f1e8c55fa105bdd3f40e5037eb0b039b5998d52c05e6cd98878dd2da5cab2"
crypto.md5("abc")  # → "900150983cd24fb0d6963f7d28e17f72"
crypto.sha1("abc")  # → "a9993e364706816aba3e25717850c26c9cd0d89d"
crypto.crc32("mzs")  # → 2744266907
```

## Подпись HMAC

```mzs
include crypto
crypto.hmac("s3cret", '{"id":7}')  # → "c48dcba22b49a9371cdf607a41016238221e38c78d72e9eccb55c75bdc0f3ebc"
crypto.hmac("key", "msg", "sha1")  # → "102900b72b7bf1031eec76b4804b66052376896b"
```

## Проверка вебхука

Подпись сравнивают через `crypto.equal`, не `==`: обычное сравнение выдаёт по времени, сколько байт совпало.

```mzs
include crypto
fn signed_ok(secret, body, signature) {
  crypto.equal(crypto.hmac(secret, body), signature)
}
body = '{"order":42}'
sig = crypto.hmac("s3cret", body)
signed_ok("s3cret", body, sig)  # → true
signed_ok("s3cret", body, "deadbeef")  # → false
```

Подпись пришла в base64 — переведите свою в base64 и сравнивайте строки:

```mzs
include crypto
want = crypto.base64(crypto.unhex(crypto.hmac("k", "body")))
want  # → "xtgR7zrrAkN81CPxq+EyCQQYZGML3E4sBN71x7ADGiM="
```

## base64 и hex

```mzs
include crypto
crypto.base64("Привет")  # → "0J/RgNC40LLQtdGC"
crypto.unbase64("0J/RgNC40LLQtdGC")  # → "Привет"
crypto.base64("?~~~ ok")  # → "P35+fiBvaw=="
crypto.base64("?~~~ ok", "url")  # → "P35-fiBvaw"
crypto.unbase64("P35-fiBvaw")  # → "?~~~ ok"
crypto.hex("é")  # → "c3a9"
crypto.unhex("c3a9")  # → "é"
```

Заголовок JWT:

```mzs
include crypto
include json
json.parse(crypto.unbase64("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"))  # → {"alg":"HS256","typ":"JWT"}
```

## Случайный токен

```mzs
include crypto
crypto.random(16).len  # → 32
```

## Ошибки

```mzs
include crypto
try crypto.unhex("abc") else (e) -> e["kind"]  # → "argument"
try crypto.hmac("k", "m", "sha3") else (e) -> e["kind"]  # → "argument"
```
