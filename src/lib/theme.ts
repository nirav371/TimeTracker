export const THEME_KEY = "tt.theme"

/** Runs in <head> before paint: saved choice wins, otherwise follow the OS. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`
