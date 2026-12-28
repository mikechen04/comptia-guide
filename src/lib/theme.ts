export const THEME_KEY = "theme";

/**
 * Runs in <head> before the page paints, so the right theme is there from the
 * first frame. A saved choice wins, otherwise it follows the system setting.
 */
export const themeScript = `(function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}
if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
document.documentElement.dataset.theme=t})()`;
