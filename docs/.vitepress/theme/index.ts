import DefaultTheme from "vitepress/theme";
import { useData } from "vitepress";
import { h, watchEffect } from "vue";
import { MZS_VERSION } from "../version";
import "./style.css";

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      "nav-bar-title-after": () => h("span", { class: "mz-version" }, `v${MZS_VERSION}`),
    }),
  setup() {
    // the Morze bot's widget follows <html data-mz-lang> live: switching the
    // docs' language switches the bot's too (its texts and the scenario's)
    const { lang } = useData();
    watchEffect(() => {
      if (typeof document !== "undefined") {
        document.documentElement.setAttribute("data-mz-lang", lang.value.slice(0, 2));
      }
    });
  },
};
