/**
 * Runs in <head> before first paint:
 *  - marks JS as available (html.js),
 *  - applies a stored theme or motion choice (no flash of the wrong theme),
 *  - pre-marks wide, motion-friendly screens with data-scene="pending" on the
 *    Lab (/lab), so the scroll scene's layout is in place from the first frame.
 *    The scene controller confirms WebGL and device limits later and falls
 *    back to data-scene="static" if anything is missing.
 * Keys must match src/lib/preferences.ts.
 */
export const PREFERENCE_BOOT_SCRIPT = `(function(){var d=document.documentElement;d.classList.add('js');var reduce=false;try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')d.setAttribute('data-theme',t);if(localStorage.getItem('motion')==='reduce'){d.setAttribute('data-motion','reduce');reduce=true;}}catch(e){}try{var c=navigator.connection;var wide=matchMedia('(min-width: 1024px) and (min-height: 600px)').matches;var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;if(wide&&!rm&&!reduce&&!(c&&c.saveData)&&location.pathname==='/lab')d.setAttribute('data-scene','pending');}catch(e){}})();`;
