/* Fetches and unpacks the models away from the page's own thread, so the keyboard keeps playing and the page can build the rest meanwhile. */
import { decode } from './room-kit-decode.js';
decode(new URL('../models/room-kit.bin', import.meta.url)).then(({ models, lightmap, moved }) => postMessage({ models, lightmap }, moved)).catch(e => postMessage({ error:String(e) }));
