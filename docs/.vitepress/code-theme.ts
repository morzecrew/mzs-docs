import type { ThemeRegistration } from "shiki";

// The Morze studio code editor's dark colours (morzebot-studio
// frontend/src/styles.css, --mz-code-*; base text from @morze/ui), for the
// languages Shiki highlights here (sh, json, go…). mzs itself goes through the
// editor's own tokenizer (mzs-highlight.ts) with the same colours in CSS.
export const studio = {
  bg: "#0d1729",
  fg: "#ececf0",
  muted: "#8a8a92",
  dim: "#a6a6ae",
  keyword: "#c4b5fd",
  atom: "#fdba74",
  number: "#fcd34d",
  string: "#86efac",
  regexp: "#f9a8d4",
  variable: "#7dd3fc",
  module: "#5eead4",
  fn: "#93c5fd",
  property: "#cbd5e1",
};

const c = studio;

export const mzsTheme: ThemeRegistration = {
  name: "mzs-studio",
  type: "dark",
  colors: {
    "editor.background": c.bg,
    "editor.foreground": c.fg,
  },
  tokenColors: [
    { settings: { foreground: c.fg, background: c.bg } },
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: c.muted, fontStyle: "italic" } },
    { scope: ["keyword", "storage", "storage.type", "keyword.control"], settings: { foreground: c.keyword, fontStyle: "bold" } },
    { scope: ["keyword.operator"], settings: { foreground: c.dim, fontStyle: "" } },
    { scope: ["constant.language", "constant.language.boolean", "constant.language.null"], settings: { foreground: c.atom } },
    { scope: ["constant.numeric"], settings: { foreground: c.number } },
    { scope: ["string", "string.quoted", "punctuation.definition.string"], settings: { foreground: c.string } },
    { scope: ["string.regexp"], settings: { foreground: c.regexp } },
    { scope: ["variable.other.normal.shell", "variable.other.positional.shell", "variable.other.special.shell", "variable.language"], settings: { foreground: c.variable } },
    { scope: ["entity.name.namespace", "entity.name.package", "entity.name.module"], settings: { foreground: c.module } },
    { scope: ["entity.name.function", "support.function", "meta.function-call"], settings: { foreground: c.fn } },
    { scope: ["entity.name.function.shell", "support.function.builtin.shell"], settings: { foreground: c.fn } },
    { scope: ["support.type.property-name", "meta.object-literal.key", "variable.other.property", "variable.other.member"], settings: { foreground: c.property } },
    { scope: ["entity.name.type", "support.type"], settings: { foreground: c.module } },
    { scope: ["punctuation", "meta.brace"], settings: { foreground: c.fg } },
    { scope: ["markup.heading"], settings: { foreground: c.keyword, fontStyle: "bold" } },
    { scope: ["invalid"], settings: { foreground: "#f87171" } },
  ],
};
