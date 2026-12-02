import DefaultTheme from "vitepress/theme";
import { h } from "vue";
import { MZS_VERSION } from "../version";
import "./style.css";

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      "nav-bar-title-after": () => h("span", { class: "mz-version" }, `v${MZS_VERSION}`),
    }),
};
