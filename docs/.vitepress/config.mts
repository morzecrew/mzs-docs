import { type DefaultTheme, defineConfig } from "vitepress";
import { mzsTheme } from "./code-theme";
import { highlightMzs } from "./mzs-highlight";

// Two languages: Russian at the root, English under /en/ — the same pages,
// the same paths. Page titles here are the sidebar's; each page has its own H1.
type Lang = "ru" | "en";
const L = (ru: string, en: string) => ({ ru, en });

const SECTIONS: {
  title: { ru: string; en: string };
  collapsed?: boolean;
  items: [path: string, title: { ru: string; en: string }][];
}[] = [
  {
    title: L("Начало", "Start"),
    items: [
      ["/", L("Введение", "Introduction")],
      ["/guide/cheatsheet", L("Шпаргалка", "Cheat sheet")],
      ["/guide/cli", L("Командная строка", "Command line")],
    ],
  },
  {
    title: L("Язык", "Language"),
    items: [
      ["/language/values", L("Значения и типы", "Values and types")],
      ["/language/operators", L("Операторы", "Operators")],
      ["/language/strings", L("Строки", "Strings")],
      ["/language/control-flow", L("Ветвления и циклы", "Control flow")],
      ["/language/destructuring", L("Деструктуризация", "Destructuring")],
      ["/language/functions", L("Функции", "Functions")],
      ["/language/errors", L("Ошибки", "Errors")],
      ["/language/regex", L("Регулярные выражения", "Regular expressions")],
      ["/language/async", L("Асинхронность", "Async")],
      ["/language/host-variables", L("Переменные хоста", "Host variables")],
      ["/language/modules", L("Свои модули", "Your own modules")],
    ],
  },
  {
    title: L("Стандартная библиотека", "Standard library"),
    items: [
      ["/stdlib/core", L("Базовые функции", "Core functions")],
      ["/stdlib/strings", L("Строки", "Strings")],
      ["/stdlib/arrays", L("Массивы", "Arrays")],
      ["/stdlib/dicts", L("Словари", "Dicts")],
      ["/stdlib/numbers", L("Числа", "Numbers")],
      ["/stdlib/ranges", L("Диапазоны", "Ranges")],
      ["/stdlib/sequences", L("Последовательности", "Sequences")],
    ],
  },
  {
    title: L("Модули", "Modules"),
    collapsed: false,
    items: ["json", "math", "time", "decimal", "crypto", "url", "csv", "http", "io", "path", "args", "test"].map(
      (m) => [`/modules/${m}`, L(m, m)] as [string, { ru: string; en: string }],
    ),
  },
  {
    title: L("Скрипты в ботах", "Scripts in bots"),
    items: [
      ["/bots/", L("Блок «Скрипт»", "The Script block")],
      ["/bots/messages", L("Сообщения", "Messages")],
      ["/bots/dialog", L("Диалог и кнопки", "Dialogue and buttons")],
      ["/bots/data", L("Данные бота", "Bot data")],
      ["/bots/http", L("HTTP-запросы", "HTTP requests")],
      ["/bots/llm", L("Нейросеть", "The language model")],
      ["/bots/limits", L("Ограничения", "Limits")],
      ["/bots/recipes", L("Рецепты", "Recipes")],
    ],
  },
];

const prefix = (lang: Lang) => (lang === "ru" ? "" : "/en");

function sidebar(lang: Lang): DefaultTheme.SidebarItem[] {
  return SECTIONS.map((s) => ({
    text: s.title[lang],
    collapsed: s.collapsed,
    items: s.items.map(([path, title]) => ({ text: title[lang], link: prefix(lang) + path })),
  }));
}

function nav(lang: Lang): DefaultTheme.NavItem[] {
  const p = prefix(lang);
  return [
    { text: lang === "ru" ? "Начало" : "Start", link: `${p}/` },
    { text: lang === "ru" ? "Язык" : "Language", link: `${p}/language/values` },
    { text: lang === "ru" ? "Библиотека" : "Library", link: `${p}/stdlib/core` },
    { text: lang === "ru" ? "Модули" : "Modules", link: `${p}/modules/json` },
    { text: lang === "ru" ? "Боты" : "Bots", link: `${p}/bots/` },
  ];
}

const ruTheme: DefaultTheme.Config = {
  nav: nav("ru"),
  sidebar: sidebar("ru"),
  outline: { level: [2, 3], label: "На странице" },
  docFooter: { prev: "Назад", next: "Дальше" },
  returnToTopLabel: "Наверх",
  sidebarMenuLabel: "Меню",
  langMenuLabel: "Язык",
  notFound: { title: "Страница не найдена", quote: "Такой страницы нет.", linkText: "К введению" },
};

const enTheme: DefaultTheme.Config = {
  nav: nav("en"),
  sidebar: sidebar("en"),
  outline: { level: [2, 3], label: "On this page" },
  docFooter: { prev: "Previous", next: "Next" },
  langMenuLabel: "Language",
};

export default defineConfig({
  title: "mzs",
  cleanUrls: true,
  appearance: "force-dark",
  lastUpdated: false,
  head: [
    ["link", { rel: "icon", href: "/logo.svg", type: "image/svg+xml" }],
    ["meta", { name: "theme-color", content: "#0a1120" }],
    // the Morze bot that answers about mzs: it speaks the page's language
    // (<html data-mz-lang>, set before it loads and kept in step by the theme)
    [
      "script",
      {},
      `document.documentElement.setAttribute("data-mz-lang", (document.documentElement.lang || "ru").slice(0, 2))`,
    ],
    ["script", { src: "https://cdn.morze.tech/studio/bots/07c8f758-c148-4430-ae34-8e11c76fd2b1.js", async: "" }],
  ],

  locales: {
    root: {
      label: "Русский",
      lang: "ru-RU",
      description: "mzs — встраиваемый скриптовый язык: справочник с примерами",
      themeConfig: ruTheme,
    },
    en: {
      label: "English",
      lang: "en-US",
      link: "/en/",
      description: "mzs, an embeddable scripting language: a reference with examples",
      themeConfig: enTheme,
    },
  },

  markdown: {
    // other languages (sh, json, go): Shiki, in the studio editor's colours
    theme: mzsTheme,
    lineNumbers: false,
    codeCopyButtonTitle: "Copy",
    // mzs: the studio editor's own tokenizer (mzs-highlight.ts)
    config(md) {
      const shiki = md.options.highlight;
      md.options.highlight = (code, lang, attrs) =>
        lang.trim().toLowerCase() === "mzs" ? highlightMzs(code) : (shiki?.(code, lang, attrs) ?? "");
    },
  },

  themeConfig: {
    logo: "/logo.svg",
    siteTitle: "mzs",
    search: {
      provider: "local",
      options: {
        locales: {
          root: {
            translations: {
              button: { buttonText: "Поиск", buttonAriaLabel: "Поиск" },
              modal: {
                displayDetails: "Подробнее",
                resetButtonTitle: "Сбросить",
                backButtonTitle: "Закрыть",
                noResultsText: "Ничего не найдено",
                footer: { selectText: "выбрать", navigateText: "перейти", closeText: "закрыть" },
              },
            },
          },
        },
      },
    },
  },
});
