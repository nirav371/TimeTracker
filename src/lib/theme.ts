import { SYSTEM_THEMES } from "./themes"

/**
 * Runs in <head> before paint. The server already rendered the saved theme;
 * this only settles "system" from the device setting and follows changes.
 */
export const THEME_SCRIPT = `(function(){try{var h=document.documentElement;if(h.dataset.themeChoice!=="system")return;var m=matchMedia("(prefers-color-scheme: dark)");var a=function(){var d=m.matches;h.dataset.theme=d?"${SYSTEM_THEMES.dark}":"${SYSTEM_THEMES.light}";h.classList.toggle("dark",d)};a();m.addEventListener("change",a)}catch(e){}})()`
