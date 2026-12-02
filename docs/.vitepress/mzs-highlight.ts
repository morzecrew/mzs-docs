/**
 * mzs highlighting for the docs: the same tokenizer as the Morze studio's
 * code editor (morzebot-studio/frontend/src/lib/mzs-language.ts, `mzsToken`),
 * driven line by line over a minimal StringStream, so a snippet here is
 * coloured exactly as it is in the editor. The colours are the editor's dark
 * ones (.mz-tok-* in theme/style.css).
 *
 * Differences from the studio: MODULES also knows the modules a script outside
 * a bot can include (io, http, args, test, rand) — the editor lists only the
 * bot sandbox's.
 */

export const KEYWORDS = new Set([
  "fn",
  "if",
  "else",
  "match",
  "while",
  "for",
  "in",
  "break",
  "next",
  "return",
  "try",
  "ensure",
  "include",
  "export",
]);
const ATOMS = new Set(["true", "false", "nil"]);
const SOFT = new Set(["record", "async", "from"]);
const MODULES = new Set([
  "bot",
  "llm",
  "json",
  "time",
  "date",
  "decimal",
  "url",
  "path",
  "csv",
  "crypto",
  "math",
  "tasks",
  // outside the bot sandbox
  "io",
  "http",
  "args",
  "test",
]);
const BUILTINS = new Set([
  "println",
  "sleep",
  "print",
  "raise",
  "assert",
  "type",
  "exit",
  "parse_int",
  "parse_float",
  "len",
  "str",
  "int",
  "float",
]);

type State = {
  operand: boolean;
  inString: '"' | "'" | null;
  member: boolean;
  heredoc?: string | null;
  pendingHeredoc?: string | null;
};

/** The part of CodeMirror's StringStream the tokenizer uses. */
class Stream {
  pos = 0;
  start = 0;
  constructor(readonly string: string) {}
  sol() {
    return this.pos === 0;
  }
  eol() {
    return this.pos >= this.string.length;
  }
  peek(): string | undefined {
    return this.string.charAt(this.pos) || undefined;
  }
  next(): string | undefined {
    if (this.pos < this.string.length) return this.string.charAt(this.pos++);
    return undefined;
  }
  eat(match: string): string | undefined {
    const ch = this.string.charAt(this.pos);
    if (ch && ch === match) {
      this.pos++;
      return ch;
    }
    return undefined;
  }
  eatSpace(): boolean {
    const start = this.pos;
    while (/[\s ]/.test(this.string.charAt(this.pos))) this.pos++;
    return this.pos > start;
  }
  skipToEnd() {
    this.pos = this.string.length;
  }
  match(pattern: RegExp): RegExpMatchArray | null {
    const m = this.string.slice(this.pos).match(pattern);
    if (m && m.index === 0 && m[0].length > 0) {
      this.pos += m[0].length;
      return m;
    }
    return null;
  }
}

const HEREDOC_OPEN = /^<<[~-]?(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1/;
const WORD = /^[\p{L}_][\p{L}\p{N}_]*/u;

function readString(stream: Stream, quote: '"' | "'"): boolean {
  let escaped = false;
  while (!stream.eol()) {
    const ch = stream.next();
    if (escaped) {
      escaped = false;
    } else if (ch === "\\" && (quote === '"' || stream.peek() === "'" || stream.peek() === "\\")) {
      escaped = true;
    } else if (ch === quote) {
      return true;
    }
  }
  return false;
}

function readRegex(stream: Stream): void {
  let escaped = false;
  let inClass = false;
  while (!stream.eol()) {
    const ch = stream.next();
    if (escaped) escaped = false;
    else if (ch === "\\") escaped = true;
    else if (ch === "[") inClass = true;
    else if (ch === "]") inClass = false;
    else if (ch === "/" && !inClass) break;
  }
  stream.match(/^[a-z]*/);
}

function mzsToken(stream: Stream, state: State): string | null {
  if (stream.sol()) {
    if (state.pendingHeredoc) {
      state.heredoc = state.pendingHeredoc;
      state.pendingHeredoc = null;
    }
    if (!state.inString && !state.heredoc) state.operand = false;
  }
  if (state.heredoc) {
    if (stream.string.trim() === state.heredoc) state.heredoc = null;
    stream.skipToEnd();
    return "string";
  }
  if (state.inString) {
    if (readString(stream, state.inString)) state.inString = null;
    state.operand = true;
    return "string";
  }
  if (stream.eatSpace()) return null;
  const member = state.member;
  state.member = false;

  if (stream.peek() === "#") {
    stream.skipToEnd();
    return "comment";
  }
  const ch = stream.peek() ?? "";
  if (ch === '"' || ch === "'") {
    stream.next();
    if (!readString(stream, ch)) state.inString = ch;
    state.operand = true;
    return "string";
  }
  const heredoc = stream.match(HEREDOC_OPEN);
  if (heredoc) {
    state.pendingHeredoc = heredoc[2];
    state.operand = true;
    return "string";
  }
  if (stream.match(/^\$[\p{L}_][\p{L}\p{N}_]*/u)) {
    state.operand = true;
    return "var";
  }
  if (stream.match(/^(?:0x[0-9a-fA-F_]+|0b[01_]+|0o[0-7_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:e[+-]?\d+)?)/)) {
    state.operand = true;
    return "number";
  }
  if (ch === "/" && !state.operand) {
    stream.next();
    readRegex(stream);
    state.operand = true;
    return "regexp";
  }
  const word = stream.match(WORD);
  if (word) {
    const w = word[0];
    state.operand = true;
    if (member) return "property";
    if (KEYWORDS.has(w)) {
      state.operand = false;
      return "keyword";
    }
    if (ATOMS.has(w)) return "atom";
    if (SOFT.has(w)) return "keyword";
    if (w === "it") return "var";
    if (MODULES.has(w)) return "module";
    if (BUILTINS.has(w) && stream.peek() === "(") return "function";
    if (stream.peek() === "(") return "function";
    return null;
  }
  if (ch === ".") {
    stream.next();
    if (stream.eat(".")) {
      stream.eat("<");
      state.operand = false;
      return "operator";
    }
    state.member = true;
    state.operand = false;
    return null;
  }
  if (ch === ")" || ch === "]" || ch === "}") {
    stream.next();
    state.operand = true;
    return null;
  }
  if (ch === "(" || ch === "[" || ch === "{") {
    stream.next();
    state.operand = false;
    return null;
  }
  if (stream.match(/^(?:->|==|!=|<=|>=|\?\?|&&|\|\||[-+*/%=<>!~?:,|&^])/)) {
    state.operand = false;
    return "operator";
  }
  stream.next();
  return null;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The snippet as VitePress expects a highlighter's output. */
export function highlightMzs(code: string): string {
  const state: State = { operand: false, inString: null, member: false, heredoc: null, pendingHeredoc: null };
  const lines = code.replace(/\n$/, "").split("\n");
  const out = lines.map((line) => {
    const stream = new Stream(line);
    let html = "";
    while (!stream.eol()) {
      stream.start = stream.pos;
      const style = mzsToken(stream, state);
      if (stream.pos === stream.start) stream.next(); // never stall
      const text = escapeHtml(line.slice(stream.start, stream.pos));
      html += style ? `<span class="mz-tok-${style}">${text}</span>` : text;
    }
    return `<span class="line">${html}</span>`;
  });
  return `<pre class="shiki mzs-studio vp-code" tabindex="0" v-pre><code>${out.join("\n")}</code></pre>`;
}
