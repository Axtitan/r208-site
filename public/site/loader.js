/* First thing on every page, before anything is drawn: light or dark, the size of the screen, the fonts, and the keyboard that opens the page. */
(function(){var d=document.documentElement,t;try{t=localStorage.getItem('r208-theme')}catch(e){}d.dataset.theme=t||d.dataset.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
var l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Unbounded:wght@300;400;500;700;800&display=swap';document.head.appendChild(l)})();
window.R208_VP=(()=>{const r=document.documentElement,touch=matchMedia('(pointer:coarse)').matches,o={w:0,h:0,g:0};
/* h: what the layout is built on. g: how tall the canvas is, never less than what can be seen */
const unit=u=>{const d=document.createElement('div');d.style.cssText='position:fixed;top:0;left:0;width:0;visibility:hidden;height:100'+u;r.append(d);const n=d.offsetHeight;d.remove();return n};
const fit=()=>{const W=innerWidth,H=innerHeight;if(!W||!H)return;if(touch&&W===o.w&&H<o.h*1.3&&scrollY>8){o.g=Math.max(o.g,H);return}o.w=W;o.m=W<760;o.h=touch?Math.min(H,unit('svh')||H):H;o.g=touch?Math.max(H,unit('lvh')):H;r.style.setProperty('--vh',o.h/100+'px')};
fit();addEventListener('resize',fit);return o})();
/* R208 keyboard loader. Types R, 2, 0, 8 on first load and between pages.
   Use: <script src="r208-loader.js"></script> in <head>, not deferred, so it is there at first paint.
   - First load: waits until the page is really on screen, types all four keys, repeats if the page is still loading, then lifts away.
   - Wrap a page's own script in R208Loader.start(function(){...}): it then sets itself up behind the keyboard, never before it.
   - R208Loader.handoff=function(rect,board){...return colour}: the page takes over the 8 key and that colour spreads out from under it.
     Return true instead when the page has just drawn this whole keyboard itself, key for key (board says where each one is): the loader then steps aside.
   - Page to page: R, 2, 0, 8, with the next page put in place behind them. If it is not ready by then, the keys go round again.
   - "Reduce motion" gets a quiet version: keys dim instead of moving, the cover fades. Back/forward skips it unless window.R208_ALWAYS. Add data-no-keys to a link to skip it there.
   - A page with a full keyboard marked data-r208-board: the loader grows into it instead of lifting.
   - document gets an "r208:reveal" event as the cover starts to lift, for page entrance animations, and "r208:open" once it is gone.
   */
(function(){
if(window.R208Loader)return;
var HTML="<style>:host{all:initial;position:fixed;inset:0;z-index:2147483000;overflow:hidden;touch-action:none}.o{position:absolute;inset:0;display:grid;place-items:center;will-change:transform}.g{position:absolute;inset:0;background:#1F2933}.o:after{content:\"\";position:absolute;left:0;right:0;top:100%;height:18px;background:#151C23}.b{position:relative;width:min(640px,88vw);aspect-ratio:1534/575.5}svg{display:block;width:100%;height:100%;overflow:visible}.t{fill:#73808f;font:600 23px Manrope,system-ui,sans-serif}@media(max-width:560px){.t{display:none}}.k,.r{position:absolute;width:5.802%;height:15.465%;will-change:transform}.r{box-sizing:border-box;border:2px solid #F5F6F7;border-radius:20%;opacity:0}.c{border-color:#FF7A59}<\/style><div class=\"o\"><div class=\"g\"><\/div><div class=\"b\"><svg viewBox=\"0 0 1534 575.5\"><rect y=\"17\" width=\"1534\" height=\"558.5\" rx=\"36\" fill=\"#151C23\"/><rect width=\"1534\" height=\"558.5\" rx=\"36\" fill=\"#2B3744\"/><g fill=\"#151C23\"><rect x=\"22.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"122.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"322.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"422.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"522.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"622.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"722.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"922.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1122.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1222.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1322.5\" y=\"30.7\" width=\"189\" height=\"89\" rx=\"18\"/><rect x=\"22.5\" y=\"135.6\" width=\"139\" height=\"89\" rx=\"18\"/><rect x=\"172.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"272.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"372.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"572.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"672.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"772.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"872.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"972.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1072.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1172.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1272.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1372.5\" y=\"135.6\" width=\"139\" height=\"89\" rx=\"18\"/><rect x=\"22.5\" y=\"240.5\" width=\"164\" height=\"89\" rx=\"18\"/><rect x=\"197.5\" y=\"240.5\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"297.5\" y=\"240.5\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"397.5\" y=\"240.5\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"497.5\" y=\"240.5\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"597.5\" y=\"240.5\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"697.5\" y=\"240.5\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"797.5\" y=\"240.5\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"897.5\" y=\"240.5\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"997.5\" y=\"240.5\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1097.5\" y=\"240.5\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1197.5\" y=\"240.5\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1297.5\" y=\"240.5\" width=\"214\" height=\"89\" rx=\"18\"/><rect x=\"22.5\" y=\"345.4\" width=\"214\" height=\"89\" rx=\"18\"/><rect x=\"247.5\" y=\"345.4\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"347.5\" y=\"345.4\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"447.5\" y=\"345.4\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"547.5\" y=\"345.4\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"647.5\" y=\"345.4\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"747.5\" y=\"345.4\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"847.5\" y=\"345.4\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"947.5\" y=\"345.4\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1047.5\" y=\"345.4\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1147.5\" y=\"345.4\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1247.5\" y=\"345.4\" width=\"264\" height=\"89\" rx=\"18\"/><rect x=\"22.5\" y=\"450.3\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"147.5\" y=\"450.3\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"272.5\" y=\"450.3\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"397.5\" y=\"450.3\" width=\"614\" height=\"89\" rx=\"18\"/><rect x=\"1022.5\" y=\"450.3\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"1147.5\" y=\"450.3\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"1272.5\" y=\"450.3\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"1397.5\" y=\"450.3\" width=\"114\" height=\"89\" rx=\"18\"/><\/g><g fill=\"#9AA7B8\"><rect x=\"222.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1022.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"472.5\" y=\"135.6\" width=\"89\" height=\"89\" rx=\"18\"/><\/g><g fill=\"#B8452A\"><rect x=\"822.5\" y=\"30.7\" width=\"89\" height=\"89\" rx=\"18\"/><\/g><g class=\"f\" fill=\"#1F2933\"><rect x=\"22.5\" y=\"22\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"122.5\" y=\"22\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"322.5\" y=\"22\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"422.5\" y=\"22\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"522.5\" y=\"22\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"622.5\" y=\"22\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"722.5\" y=\"22\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"922.5\" y=\"22\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1122.5\" y=\"22\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1222.5\" y=\"22\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1322.5\" y=\"22\" width=\"189\" height=\"89\" rx=\"18\"/><rect x=\"22.5\" y=\"126.9\" width=\"139\" height=\"89\" rx=\"18\"/><rect x=\"172.5\" y=\"126.9\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"272.5\" y=\"126.9\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"372.5\" y=\"126.9\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"572.5\" y=\"126.9\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"672.5\" y=\"126.9\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"772.5\" y=\"126.9\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"872.5\" y=\"126.9\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"972.5\" y=\"126.9\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1072.5\" y=\"126.9\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1172.5\" y=\"126.9\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1272.5\" y=\"126.9\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1372.5\" y=\"126.9\" width=\"139\" height=\"89\" rx=\"18\"/><rect x=\"22.5\" y=\"231.8\" width=\"164\" height=\"89\" rx=\"18\"/><rect x=\"197.5\" y=\"231.8\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"297.5\" y=\"231.8\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"397.5\" y=\"231.8\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"497.5\" y=\"231.8\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"597.5\" y=\"231.8\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"697.5\" y=\"231.8\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"797.5\" y=\"231.8\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"897.5\" y=\"231.8\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"997.5\" y=\"231.8\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1097.5\" y=\"231.8\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1197.5\" y=\"231.8\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1297.5\" y=\"231.8\" width=\"214\" height=\"89\" rx=\"18\"/><rect x=\"22.5\" y=\"336.7\" width=\"214\" height=\"89\" rx=\"18\"/><rect x=\"247.5\" y=\"336.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"347.5\" y=\"336.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"447.5\" y=\"336.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"547.5\" y=\"336.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"647.5\" y=\"336.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"747.5\" y=\"336.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"847.5\" y=\"336.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"947.5\" y=\"336.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1047.5\" y=\"336.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1147.5\" y=\"336.7\" width=\"89\" height=\"89\" rx=\"18\"/><rect x=\"1247.5\" y=\"336.7\" width=\"264\" height=\"89\" rx=\"18\"/><rect x=\"22.5\" y=\"441.6\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"147.5\" y=\"441.6\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"272.5\" y=\"441.6\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"397.5\" y=\"441.6\" width=\"614\" height=\"89\" rx=\"18\"/><rect x=\"1022.5\" y=\"441.6\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"1147.5\" y=\"441.6\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"1272.5\" y=\"441.6\" width=\"114\" height=\"89\" rx=\"18\"/><rect x=\"1397.5\" y=\"441.6\" width=\"114\" height=\"89\" rx=\"18\"/><\/g><g class=\"t\"><text x=\"37.5\" y=\"56\">`<\/text><text x=\"137.5\" y=\"56\">1<\/text><text x=\"337.5\" y=\"56\">3<\/text><text x=\"437.5\" y=\"56\">4<\/text><text x=\"537.5\" y=\"56\">5<\/text><text x=\"637.5\" y=\"56\">6<\/text><text x=\"737.5\" y=\"56\">7<\/text><text x=\"937.5\" y=\"56\">9<\/text><text x=\"1137.5\" y=\"56\">-<\/text><text x=\"1237.5\" y=\"56\">=<\/text><text x=\"1337.5\" y=\"56\">Delete<\/text><text x=\"37.5\" y=\"160.9\">Tab<\/text><text x=\"187.5\" y=\"160.9\">Q<\/text><text x=\"287.5\" y=\"160.9\">W<\/text><text x=\"387.5\" y=\"160.9\">E<\/text><text x=\"587.5\" y=\"160.9\">T<\/text><text x=\"687.5\" y=\"160.9\">Y<\/text><text x=\"787.5\" y=\"160.9\">U<\/text><text x=\"887.5\" y=\"160.9\">I<\/text><text x=\"987.5\" y=\"160.9\">O<\/text><text x=\"1087.5\" y=\"160.9\">P<\/text><text x=\"1187.5\" y=\"160.9\">[<\/text><text x=\"1287.5\" y=\"160.9\">]<\/text><text x=\"1387.5\" y=\"160.9\">\\<\/text><text x=\"37.5\" y=\"265.8\">Caps<\/text><text x=\"212.5\" y=\"265.8\">A<\/text><text x=\"312.5\" y=\"265.8\">S<\/text><text x=\"412.5\" y=\"265.8\">D<\/text><text x=\"512.5\" y=\"265.8\">F<\/text><text x=\"612.5\" y=\"265.8\">G<\/text><text x=\"712.5\" y=\"265.8\">H<\/text><text x=\"812.5\" y=\"265.8\">J<\/text><text x=\"912.5\" y=\"265.8\">K<\/text><text x=\"1012.5\" y=\"265.8\">L<\/text><text x=\"1112.5\" y=\"265.8\">;<\/text><text x=\"1212.5\" y=\"265.8\">&#x27;<\/text><text x=\"1312.5\" y=\"265.8\">Enter<\/text><text x=\"37.5\" y=\"370.7\">Shift<\/text><text x=\"262.5\" y=\"370.7\">Z<\/text><text x=\"362.5\" y=\"370.7\">X<\/text><text x=\"462.5\" y=\"370.7\">C<\/text><text x=\"562.5\" y=\"370.7\">V<\/text><text x=\"662.5\" y=\"370.7\">B<\/text><text x=\"762.5\" y=\"370.7\">N<\/text><text x=\"862.5\" y=\"370.7\">M<\/text><text x=\"962.5\" y=\"370.7\">,<\/text><text x=\"1062.5\" y=\"370.7\">.<\/text><text x=\"1162.5\" y=\"370.7\">/<\/text><text x=\"1262.5\" y=\"370.7\">Shift<\/text><text x=\"37.5\" y=\"475.6\">Ctrl<\/text><text x=\"162.5\" y=\"475.6\">Fn<\/text><text x=\"287.5\" y=\"475.6\">Alt<\/text><text x=\"1037.5\" y=\"475.6\">Alt<\/text><text x=\"1162.5\" y=\"475.6\">Fn<\/text><text x=\"1287.5\" y=\"475.6\">Ctrl<\/text><text x=\"1412.5\" y=\"475.6\">Ctrl<\/text><\/g><\/svg><i class=\"r\" style=\"left:30.802%;top:22.050%\"><\/i><i class=\"r\" style=\"left:14.505%;top:3.823%\"><\/i><i class=\"r\" style=\"left:66.656%;top:3.823%\"><\/i><i class=\"r c\" style=\"left:53.618%;top:3.823%\"><\/i><svg class=\"k\" style=\"left:30.802%;top:22.050%\" viewBox=\"0 0 100 100\"><rect width=\"100\" height=\"100\" rx=\"20\" fill=\"#F5F6F7\"/><g transform=\"translate(50 50) scale(1.3) translate(-50 -50)\"><path fill=\"#1F2933\" fill-rule=\"evenodd\" d=\"M34.15 36.85 36.46 33.59 58.41 33.59 58.41 41.52 66.25 41.52 59.26 51.72 53.22 51.72 63.61 66.52 52.77 66.52 43.83 52.00 43.83 66.52 34.15 66.52ZM43.83 41.52 58.27 41.52 51.52 51.72 43.83 51.72Z\"/><\/g><\/svg><svg class=\"k\" style=\"left:14.505%;top:3.823%\" viewBox=\"0 0 100 100\"><rect width=\"100\" height=\"100\" rx=\"20\" fill=\"#F5F6F7\"/><g transform=\"translate(50 50) scale(1.3) translate(-50 -50)\"><path fill=\"#1F2933\" d=\"M33.14 45.44C33.33 42.86 34.19 40.62 35.71 38.74C37.24 36.86 39.26 35.41 41.8 34.39C44.33 33.37 47.19 32.87 50.37 32.87C53.41 32.87 56.07 33.33 58.34 34.25C60.61 35.17 62.38 36.45 63.64 38.1C64.91 39.74 65.54 41.64 65.54 43.81C65.54 45.49 65.09 47.05 64.18 48.5C63.27 49.95 61.85 51.37 59.91 52.76C57.97 54.15 55.43 55.61 52.29 57.13L43.26 61.66L42.91 59.32H66.44V66.52H33.84V60.2L47.98 52.23C50.2 50.99 51.91 49.93 53.13 49.07C54.35 48.21 55.21 47.42 55.71 46.69C56.21 45.96 56.46 45.17 56.46 44.34C56.46 43.44 56.22 42.66 55.73 42C55.25 41.34 54.53 40.82 53.58 40.44C52.62 40.06 51.44 39.88 50.04 39.88C48.28 39.88 46.85 40.13 45.73 40.63C44.61 41.13 43.78 41.81 43.22 42.65C42.67 43.49 42.33 44.42 42.22 45.44H33.14Z\"/><\/g><\/svg><svg class=\"k\" style=\"left:66.656%;top:3.823%\" viewBox=\"0 0 100 100\"><rect width=\"100\" height=\"100\" rx=\"20\" fill=\"#F5F6F7\"/><g transform=\"translate(50 50) scale(1.3) translate(-50 -50)\"><path fill=\"#1F2933\" d=\"M50 67.24C46.26 67.24 43 66.53 40.23 65.1C37.46 63.67 35.31 61.67 33.79 59.09C32.27 56.51 31.51 53.5 31.51 50.06C31.51 46.61 32.27 43.6 33.79 41.02C35.31 38.44 37.46 36.44 40.23 35.01C43 33.58 46.26 32.87 50 32.87C53.74 32.87 57 33.58 59.76 35.01C62.53 36.44 64.67 38.44 66.19 41.02C67.71 43.59 68.47 46.6 68.47 50.05C68.47 53.5 67.71 56.51 66.19 59.09C64.67 61.67 62.53 63.67 59.76 65.1C57 66.53 53.74 67.24 50 67.24ZM50.02 59.85C52.98 59.85 55.28 58.99 56.93 57.28C58.57 55.56 59.39 53.16 59.39 50.05C59.39 46.93 58.57 44.52 56.93 42.82C55.28 41.11 52.98 40.26 50 40.26C47.05 40.26 44.74 41.11 43.08 42.82C41.42 44.52 40.6 46.93 40.6 50.04C40.6 53.15 41.42 55.57 43.08 57.28C44.74 58.99 47.05 59.85 50.02 59.85Z\"/><\/g><\/svg><svg class=\"k\" style=\"left:53.618%;top:3.823%\" viewBox=\"0 0 100 100\"><rect width=\"100\" height=\"100\" rx=\"20\" fill=\"#FF7A59\"/><g transform=\"translate(50 50) scale(1.3) translate(-50 -50)\"><path fill=\"#1F2933\" d=\"M50.01 32.87C55.42 32.87 59.57 33.7 62.43 35.36C65.3 37.02 66.73 39.33 66.73 42.29C66.73 44.93 65.48 46.92 62.99 48.25C60.5 49.59 57.03 50.18 52.58 50.02V49.15C57.37 48.78 61.09 49.3 63.75 50.71C66.41 52.12 67.74 54.34 67.74 57.37C67.74 60.57 66.23 63.01 63.2 64.7C60.17 66.4 55.78 67.24 50.01 67.24C44.25 67.24 39.86 66.4 36.83 64.7C33.79 63.01 32.28 60.57 32.28 57.37C32.28 54.34 33.61 52.12 36.28 50.7C38.94 49.29 42.66 48.77 47.43 49.15V50.02C43 50.18 39.53 49.59 37.03 48.25C34.54 46.92 33.29 44.93 33.29 42.29C33.29 39.33 34.72 37.02 37.59 35.36C40.45 33.7 44.59 32.87 50.01 32.87ZM50.01 60.3C52.79 60.3 54.9 59.98 56.35 59.35C57.8 58.72 58.53 57.8 58.53 56.59C58.53 55.35 57.8 54.43 56.35 53.83C54.9 53.23 52.79 52.93 50.01 52.93C47.23 52.93 45.11 53.23 43.66 53.83C42.21 54.43 41.49 55.35 41.49 56.59C41.49 57.8 42.21 58.72 43.66 59.35C45.11 59.98 47.23 60.3 50.01 60.3ZM50.01 46.65C51.66 46.65 53.05 46.52 54.19 46.26C55.33 46.01 56.2 45.63 56.78 45.11C57.37 44.6 57.67 43.97 57.67 43.22C57.67 42.13 57.01 41.29 55.7 40.7C54.39 40.11 52.49 39.81 50.01 39.81C47.54 39.81 45.64 40.11 44.33 40.7C43.01 41.29 42.35 42.13 42.35 43.22C42.35 43.97 42.64 44.6 43.23 45.11C43.82 45.63 44.68 46.01 45.82 46.26C46.96 46.52 48.36 46.65 50.01 46.65Z\"/><\/g><\/svg><\/div><\/div>";
var d=document,KEY='r208-keys',calm=matchMedia('(prefers-reduced-motion:reduce)'),now=null;
var FIRST=[220,400,580,800],LIFT=420,EASE='cubic-bezier(.76,0,.24,1)';
function store(v){try{v?sessionStorage.setItem(KEY,JSON.stringify(v)):sessionStorage.removeItem(KEY)}catch(e){}}
function stored(){try{var v=JSON.parse(sessionStorage.getItem(KEY));store();return v&&Date.now()-v.t<15000?v.n:0}catch(e){return 0}}
var painted=false,queue=[],pend=0;
function run(f){try{f()}finally{pend--}}
function flush(){painted=true;queue.splice(0).forEach(run)}
function start(f){pend++;if(painted||!now)run(f);else queue.push(f)}
/* frames only come while the page can be seen, so a tab opened in the background waits here */
function frames(n,f){requestAnimationFrame(function(){n>1?frames(n-1,f):f()})}
/* inside a viewer the page may still be hidden behind the viewer's own loading screen: hold the first key until it is not */
function shown(el,f){
  if(window===window.top)return f();
  var io=null,done=false,ok=function(){if(done)return;done=true;if(io)io.disconnect();f()},late=function(){setTimeout(ok,450)};
  try{io=new IntersectionObserver(function(l){l.forEach(function(e){if(e.isVisible)ok()})},{trackVisibility:true,delay:100});io.observe(el)}catch(e){}
  if(d.readyState==='complete')late();else addEventListener('load',late);
  setTimeout(ok,3500);
}
function Board(){
  var host=d.createElement('div'),s=host.attachShadow({mode:'open'});host.setAttribute('aria-hidden','true');s.innerHTML=HTML;
  d.documentElement.appendChild(host);
  this.host=host;this.cover=s.querySelector('.o');this.ground=s.querySelector('.g');this.board=s.querySelector('.b');this.keys=s.querySelectorAll('.k');this.rings=s.querySelectorAll('.r');this.timers=[];
}
Board.prototype={
  after:function(ms,f){this.timers.push(setTimeout(f,ms))},
  press:function(i,at){
    var big=i===3?3.2:2.1;
    if(calm.matches){this.rings[i].animate([{opacity:0},{opacity:1,offset:.3},{opacity:0}],{duration:420,delay:at});return this.keys[i].animate([{opacity:1},{opacity:.45,offset:.35},{opacity:1}],{duration:300,delay:at})}
    var a=this.keys[i].animate([{transform:'none',easing:'cubic-bezier(.3,0,.2,1)'},{transform:'translateY(9.5%) scale(.965)',offset:.28},{transform:'translateY(9.5%) scale(.965)',offset:.5,easing:'cubic-bezier(.2,.8,.3,1)'},{transform:'none'}],{duration:250,delay:at});
    this.rings[i].animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale('+big+')'}],{duration:i===3?560:420,delay:at+70,easing:'cubic-bezier(.16,.8,.3,1)'});
    return a;
  },
  lift:function(){
    var me=this;if(me.gone)return;me.gone=true;me.timers.forEach(clearTimeout);me.host.style.pointerEvents='none';
    var over=false,end=function(){if(over)return;over=true;me.host.remove();if(now===me)now=null;d.dispatchEvent(new Event('r208:open'))};
    var hand=window.R208Loader.handoff,tint=null;
    if(hand&&!calm.matches)try{tint=hand(me.keys[3].getBoundingClientRect(),me.map())}catch(e){setTimeout(function(){throw e})}
    d.dispatchEvent(new Event('r208:reveal'));
    if(tint===true){me.ground.style.opacity=0;me.board.animate([{opacity:1},{opacity:0}],{duration:120,fill:'forwards'}).onfinish=end;setTimeout(end,500);return}
    if(tint){me.hatch(tint,end);return}
    if(calm.matches){me.cover.animate([{opacity:1},{opacity:0}],{duration:320,fill:'forwards'}).onfinish=end;setTimeout(end,700);return}
    var to=me.target();
    if(to){me.grow(to,end);return}
    me.cover.animate([{transform:'none'},{transform:'translateY(calc(-100% - 18px))'}],{duration:LIFT,easing:EASE,fill:'forwards'}).onfinish=end;
    setTimeout(end,LIFT+300);
  },
  map:function(){
    /* where everything is, in pixels. unit: one key and its gap */
    var box=function(k){return k.getBoundingClientRect()},s=this.board.querySelector('svg');
    return{unit:box(this.board).width*100/1534,plate:box(s.querySelectorAll('rect')[1]),keys:[].map.call(this.keys,box),dark:[].map.call(s.querySelectorAll('.f rect'),box)};
  },
  target:function(){
    /* a full keyboard already on the page, on screen, with the same proportions */
    var to=d.querySelector('[data-r208-board]');if(!to)return null;
    var a=to.getBoundingClientRect(),b=this.board.getBoundingClientRect();
    return a.width>b.width*.9&&a.top>=0&&a.top<innerHeight*.7&&Math.abs(a.width/a.height-2.747)<.12?to:null;
  },
  grow:function(to,end){
    var a=to.getBoundingClientRect(),b=this.board.getBoundingClientRect(),k=a.width/b.width,me=this,ms=620;
    to.style.visibility='hidden';this.board.style.transformOrigin='0 0';
    this.ground.animate([{opacity:1},{opacity:0}],{duration:ms*.8,easing:'ease-in-out',fill:'forwards'});
    var done=false,swap=function(){if(done)return;done=true;to.style.visibility='';me.board.animate([{opacity:1},{opacity:0}],{duration:140,fill:'forwards'}).onfinish=end;setTimeout(end,400)};
    this.board.animate([{transform:'none'},{transform:'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px) scale('+k+')'}],{duration:ms,easing:'cubic-bezier(.65,0,.15,1)',fill:'forwards'}).onfinish=swap;
    setTimeout(swap,ms+300);
  },
  hatch:function(tint,end){
    /* the 8 has left the keyboard: the board recoils and the page's colour spreads from the empty socket, key-shaped */
    var me=this,r=me.keys[3].getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,h=1.15*Math.max(x,innerWidth-x,y,innerHeight-y),ms=680;
    me.keys[3].animate([{opacity:1},{opacity:0}],{duration:90,fill:'forwards'});
    me.board.animate([{transform:'none'},{transform:'translateY(16px) scale(.96)'}],{duration:260,easing:'cubic-bezier(.2,.8,.3,1)',fill:'forwards'});
    [[document.documentElement.dataset.theme==='dark'?'#4A5B6D':'#F5F6F7',60],[tint,170]].forEach(function(w,i){
      var s=d.createElement('div');s.style.cssText='position:absolute;left:'+(x-h)+'px;top:'+(y-h)+'px;width:'+2*h+'px;height:'+2*h+'px;border-radius:20%;background:'+w[0]+';will-change:transform;transform:scale(0)';
      me.cover.appendChild(s);
      var a=s.animate([{transform:'scale('+r.width/2/h*.8+')'},{transform:'none'}],{duration:ms-w[1],delay:w[1],easing:'cubic-bezier(.55,0,.2,1)',fill:'forwards'});if(i)a.onfinish=end;
    });
    setTimeout(end,ms+500);
  },
  drop:function(){this.gone=true;this.timers.forEach(clearTimeout);this.host.remove();if(now===this)now=null}
};
/* open as soon as the page is parsed and its headline font is in; never wait long for a slow font server */
function ready(ms){
  var font=false;if(d.fonts)d.fonts.forEach(function(f){if(/Unbounded/.test(f.family)&&f.status==='loaded')font=true});
  if(pend&&ms<9000)return false;
  return d.readyState==='complete'||ms>7000||(d.readyState!=='loading'&&(font&&ms>2200||ms>4000));
}
function first(){
  if(now)return;
  var b=now=new Board();
  frames(2,function(){
    /* the keyboard is on screen. The page sets itself up behind it now, all at once, so the keys and the hand-over never stutter.
       A page that is slow to arrive does not hold the keys back for long. */
    flush();
    var t1=performance.now();
    (function wait(){d.readyState!=='loading'&&!pend||performance.now()-t1>1500?frames(2,play):b.after(30,wait)})();
  });
  function play(){
    shown(b.host,function(){
      var t0=performance.now();
      (function type(){
        var a,next=function(){next=function(){};ready(performance.now()-t0)?b.after(110,function(){b.lift()}):b.after(260,type)};
        FIRST.forEach(function(at,i){a=b.press(i,at)});
        /* counted from the last key itself, not a clock: a busy computer cannot cut it short */
        a.onfinish=function(){next()};b.after(5000,function(){next()});
      })();
    });
  }
}
/* one round: the keys from number n on, in order. When the last one is back up, done() if the page is ready, otherwise R, 2, 0 and 8 again.
   It is counted from the last key itself, so a round is always finished before the page opens, however busy the computer is. */
var STEP=[0,150,310,480];
function round(b,n,at,ok,done,each){
  var a,over=false,end=function(){if(over||b.gone)return;over=true;ok()?b.after(90,done):b.after(240,function(){round(b,0,0,ok,done,each)})};
  for(var i=n;i<4;i++){a=b.press(i,at+STEP[i]-STEP[n]);if(each)b.after(at+STEP[i]-STEP[n],each.bind(null,i))}
  a.onfinish=end;b.after(at+3000,end);
}
function arrive(n){
  if(calm.matches)return;
  var b=now=new Board(),t0=performance.now();
  frames(2,flush);
  round(b,n,60,function(){return d.readyState!=='loading'&&!pend||performance.now()-t0>15000},function(){b.lift()});
}
function go(url){
  var turn=window.R208Loader.turn;
  if(calm.matches){if(turn)turn(url).then(function(f){f()},function(){location.assign(url)});else location.assign(url);return}
  if(now)return;
  var b=now=new Board(),t0=performance.now(),there=false,left=false,open=function(){b.lift()},
  /* the browser fetches the page itself. The keys go on until it takes over, and the next page carries on from the same key */
  leave=function(){if(left||there)return;left=true;location.assign(url)};
  b.cover.animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:300,easing:'cubic-bezier(.3,.7,.2,1)'});
  round(b,0,170,function(){return there&&(!pend||performance.now()-t0>20000)},open,function(i){if(left)store({n:(i+1)%4,t:Date.now()})});
  if(turn){
    /* the next page is put in place while the cover is shut */
    var got=turn(url);
    b.after(470,function(){got.then(function(f){if(left||b.gone)return;f();there=true},function(){leave()})});
    b.after(12000,leave);
  }else b.after(430,leave);
  /* no page at all: hand back the one that was there */
  b.after(26000,function(){if(!there){store();b.lift()}});
}
function inside(a){
  if(!a||!a.href||a.target&&a.target!=='_self'||a.hasAttribute('download')||a.closest('[data-no-keys]'))return false;
  if(a.protocol!==location.protocol||a.host!==location.host)return false;
  var L=window.R208Loader,here=L.here?L.here():location.pathname;if(a.pathname===here&&(L.here||a.search===location.search)){if(L.here&&!a.hash){L.top=1}return false}
  return !/\.(?!html?$)[a-z0-9]{2,5}$|^\/(admin|api|try|open)(\/|$)/i.test(a.pathname);
}
function link(e){return e.target&&e.target.closest?e.target.closest('a[href]'):null}
d.addEventListener('click',function(e){
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  var a=link(e);if(!a)return;window.R208Loader.top=0;if(!inside(a)){if(window.R208Loader.top){e.preventDefault();scrollTo({top:0,behavior:calm.matches?'auto':'smooth'})}return}
  if(a.dataset.about&&window.R208)window.R208.about=a.dataset.about;
  e.preventDefault();go(a.href);
});
var seen={};
function warm(e){
  if(window.R208Loader.turn)return; /* the site fetches ahead by itself (app.js), and twice would be once too many */
  var a=link(e);if(!inside(a)||seen[a.href]||!/^http/.test(a.protocol))return;
  seen[a.href]=1;var l=d.createElement('link');l.rel='prefetch';l.href=a.href;d.head.appendChild(l);
}
d.addEventListener('pointerover',warm,{passive:true});d.addEventListener('focusin',warm);
addEventListener('pageshow',function(e){if(e.persisted){store();if(now)now.drop()}});
window.R208Loader={wait:function(p){pend++;var f=function(){pend--};p.then(f,f)},play:first,go:go,start:start,handoff:null,busy:function(){return !!now},key:function(){return now&&!now.gone?now.keys[3].getBoundingClientRect():null}};
var nav=(performance.getEntriesByType('navigation')[0]||{}).type,n=stored();
if(n)arrive(n);else if(nav!=='back_forward'||window.R208_ALWAYS)first();
})();
R208Loader.wait(new Promise(function(r){window.R208_UP=r}));
