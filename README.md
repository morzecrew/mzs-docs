# mzs docs

The documentation site for [mzs](https://github.com/morzecrew/mzs), the embeddable scripting language the
Morze studio's bots run: **https://docs.mzs.morze.tech** (Russian) and **https://docs.mzs.morze.tech/en/**
(English).

Built with [VitePress](https://vitepress.dev). Dark theme only; mzs code is highlighted by the same
tokenizer, in the same colours, as the code editor of the Morze studio.

## Layout

| Path | What |
|---|---|
| `docs/*.md`, `docs/<section>/*.md` | Russian pages (the root locale) |
| `docs/en/…` | English pages, at the same paths |
| `docs/.vitepress/config.mts` | both locales, the sidebar, the nav |
| `docs/.vitepress/mzs-highlight.ts` | mzs highlighting (the studio editor's tokenizer) |
| `docs/.vitepress/version.ts` | the mzs version shown next to the title |
| `scripts/check-examples.mjs` | runs every example through the interpreter |
| `scripts/stub/` | stand-ins for the Router's `bot` and `llm` modules, for the bot pages |

## Working on it

```sh
npm install
npm run mzs:build     # builds the interpreter from ../mzs into .bin/mzs
npm run dev           # http://localhost:5173
npm run check         # every example, both languages
npm run build
```

## Every example is checked

`npm run check` runs each ` ```mzs ` block with the real interpreter (`$MZS`, else `.bin/mzs`, else `mzs`
on the PATH) and fails when a block errors or a result differs:

- `expr  # → value` on a top-level line: `inspect(expr)` must print exactly `value`;
- a ` ```text ` block right after a code block is its exact stdout;
- `<!-- error -->` before a block: it must fail (a ` ```text ` after it holds a line of the error);
- `<!-- no-run -->`: compiled only (network, servers); `<!-- no-check -->`: skipped.

Pages under `docs/bots/` and `docs/en/bots/` run with the stub modules of `scripts/stub/` and the host
variables of `scripts/stub/vars.json` / `vars.en.json`, as a «Script» block runs in the Router.

The check also fails when `docs/.vitepress/version.ts` is not the interpreter's `mzs --version`.

## Deploying

`npm run deploy` checks, builds and copies `docs/.vitepress/dist/` to the server, where Caddy serves it
as static files.
