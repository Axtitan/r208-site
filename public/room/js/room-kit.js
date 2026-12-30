/* Room 208: the furniture and the light in the room. Both are made in Blender (scripts/room-kit): the models come in one packed file,
   and the soft light on them (daylight and night, with all its bouncing about) is worked out there too and stored with them.
   What moves or switches here is added on top: the sun through the bars, the lamps, the screens. */
import { recolour } from './room-skin.js';
import * as THREE from '../vendor/three-0.160/three.module.min.js';

// 0 by day, 1 by night, and everything between while the light changes
export const light = { night:{ value:0 }, time:{ value:0 }, wind:{ value:0 }, lmDay:{ value:null }, lmNight:{ value:null }, atlas:{ value:new THREE.Vector4(1, 1, 1, 1) },
  // the general light on things that weren't there for the baking: from above and from below, by day and by night
  up0:{ value:new THREE.Color(.86, .83, .80) }, dn0:{ value:new THREE.Color(.50, .43, .38) }, up1:{ value:new THREE.Color(.27, .27, .40) }, dn1:{ value:new THREE.Color(.20, .15, .16) },
  sky0:{ value:new THREE.Color(.75, .86, .95) }, sky1:{ value:new THREE.Color(.10, .13, .26) } };

const VERT_PARS = `
#if defined(KIT_BAKED)
  attribute vec4 aDay; attribute vec4 aNight; varying vec3 vE;
#elif defined(KIT_AO)
  attribute vec4 aDay; varying vec3 vE;
#endif
varying vec3 vWp; varying vec3 vWn; uniform float uNight; uniform float uTime; uniform float uWind;
`;
const VERT = `
#ifdef KIT_LEAF
  { vec4 lp = modelMatrix * vec4(transformed, 1.); float k = uv.x*uv.x*(.0035 + .012*uWind); transformed += k*vec3(sin(uTime*1.7 + lp.x*9. + lp.y*4.), .6*sin(uTime*2.3 + lp.z*11.), cos(uTime*1.3 + lp.z*7. + lp.y*5.)); }
#endif
#ifdef KIT_CURTAIN
  { vec4 lp = modelMatrix * vec4(transformed, 1.); float k = transformed.y*transformed.y; transformed.z += k*((.006 + .03*uWind)*(sin(uTime*1.25 + lp.x*4.) + .45*sin(uTime*2.1 + lp.x*13. + transformed.y*2.6)) + .045*uWind); transformed.x += k*(.003 + .012*uWind)*sin(uTime*.9 + lp.x*3.); }
#endif
#include <project_vertex>
{ vec4 kp = vec4(transformed, 1.); vec3 kn = objectNormal;
  #ifdef USE_INSTANCING
    kp = instanceMatrix * kp; kn = mat3(instanceMatrix) * kn;
  #endif
  vWp = (modelMatrix * kp).xyz; vWn = mat3(modelMatrix) * kn; }
#if defined(KIT_BAKED)
  vE = mix(aDay.rgb*aDay.rgb, aNight.rgb*aNight.rgb, uNight)*1.6;
#elif defined(KIT_AO)
  vE = aDay.rgb*aDay.rgb;
#endif
`;
const FRAG_PARS = `
#if defined(KIT_BAKED) || defined(KIT_AO)
  varying vec3 vE;
#endif
varying vec3 vWp; varying vec3 vWn; uniform float uNight; uniform vec3 uUp0, uDn0, uUp1, uDn1, uSky0, uSky1;
#ifdef KIT_SHELL
  uniform sampler2D uLmDay, uLmNight;
  const vec2 LA = vec2(LM_W, LM_H);
  vec3 roomLight(vec2 o, vec2 s, vec2 uv){ vec2 t = (o + clamp(uv*s, vec2(.5), s - .5))/LA; vec3 a = texture2D(uLmDay, t).rgb, b = texture2D(uLmNight, t).rgb; return mix(a*a, b*b, uNight)*1.6; }
  vec3 shellLight(vec3 p){
    vec2 f = vec2((p.x + 3.)/6., (p.z + 2.6)/7.);
    #if KIT_SHELL == 1
      return roomLight(vec2(0.), vec2(LM_NX, LM_NZ), f);
    #elif KIT_SHELL == 2
      return roomLight(vec2(LM_NX, 0.), vec2(LM_NX, LM_NZ), f);
    #else
      float y = p.y/2.4, n = abs(p.z + 2.6), s = abs(p.z - 4.4), w = abs(p.x + 3.), e = abs(p.x - 3.), m = min(min(n, s), min(w, e));
      return m == n ? roomLight(vec2(0., LM_NZ), vec2(LM_NX, LM_NY), vec2(f.x, y)) : m == s ? roomLight(vec2(LM_NX, LM_NZ), vec2(LM_NX, LM_NY), vec2(f.x, y)) :
        m == w ? roomLight(vec2(0., LM_NZ + LM_NY), vec2(LM_NZ, LM_NY), vec2(f.y, y)) : roomLight(vec2(LM_NZ, LM_NZ + LM_NY), vec2(LM_NZ, LM_NY), vec2(f.y, y));
    #endif
  }
  #if KIT_SHELL == 1
    // the glaze on the tiles: the windows, lying in the floor
    float pane(vec2 q, vec2 c, vec2 h, float b){ vec2 d = smoothstep(h + b, h - b, abs(q - c)); return d.x*d.y; }
    vec3 glaze(vec3 p, vec3 light){ vec3 v = normalize(p - cameraPosition), r = vec3(v.x, -v.y, v.z); float fr = .03 + .75*pow(1. - abs(v.y), 4.), m = 0.;
      if (r.z < -.02){ float t = (-2.6 - p.z)/r.z, b = .05 + t*.05; vec2 q = (p + r*t).xy; m = pane(q, vec2(-.5, 1.52), vec2(.55, .54), b) + pane(q, vec2(1.33, 1.52), vec2(.5, .54), b); }
      else if (r.z > .02){ float t = (4.4 - p.z)/r.z, b = .05 + t*.05; vec2 q = (p + r*t).xy; m = pane(q, vec2(.3, 1.52), vec2(.6, .54), b); }
      return mix(uSky0, uSky1, uNight)*m*fr*smoothstep(.08, .55, dot(light, vec3(.4)))*.9; }
  #endif
#endif
vec3 shoulder(vec3 c){ vec3 h = max(c - .72, 0.); return min(c, .72) + .28*(1. - exp(-h/.28)); }
`;
const LIGHTS = `
  vec3 wn = normalize(vWn);
  #ifdef DOUBLE_SIDED
    wn *= faceDirection;
  #endif
  vec3 E = mix(mix(uDn0, uUp0, wn.y*.5 + .5), mix(uDn1, uUp1, wn.y*.5 + .5), uNight);
  #if defined(KIT_BAKED)
    E = vE;
  #elif defined(KIT_AO)
    E *= vE;
  #elif defined(KIT_SHELL)
    E = shellLight(vWp);
  #endif
  // the light was baked with peach walls: take most of that out again (all of it on the floor, where the small light map shows as pink and green patches)
  #if defined(KIT_SHELL) && KIT_SHELL == 1
    E = vec3(dot(E, vec3(.3, .59, .11)));
  #else
    E = mix(E, vec3(dot(E, vec3(.3, .59, .11))), mix(.72, .42, uNight));
  #endif
  vec3 E0 = E;
  #if NUM_DIR_LIGHTS > 0
    { float d = dot(normal, directionalLights[0].direction), s = 1.;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        s = receiveShadow ? getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]) : 0.;
      #endif
      #ifdef KIT_LEAF
        d = abs(d)*.7 + .3;
      #endif
      E += directionalLights[0].color*smoothstep(0., .4, d)*(.5 + .5*max(d, 0.))*s*RECIPROCAL_PI; }
  #endif
  #if NUM_POINT_LIGHTS > 0
    vec3 lv; float ld;
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      lv = pointLights[ i ].position + vViewPosition; ld = length( lv );
      E += pointLights[ i ].color * ( pointLights[ i ].distance > 0. ? pow2( saturate( 1. - pow4( ld / pointLights[ i ].distance ) ) ) : 1. ) / ( ld * ld + .16 ) * pow2( dot( normal, lv / ld ) * .5 + .5 ) * RECIPROCAL_PI;
    }
    #pragma unroll_loop_end
  #endif
  reflectedLight.indirectDiffuse = diffuseColor.rgb*E;
  #if defined(KIT_SHELL)
    #if KIT_SHELL == 1
      reflectedLight.indirectDiffuse += glaze(vWp, E0);
    #endif
  #endif
`;
let LM = { w:1, h:1, nx:1, ny:1, nz:1 };

// the one material the room is made of. kit: BAKED (light stored in it), AO (its own creases stored in it), SHELL (floor 1, ceiling 2, walls 3), LEAF (sways)
export class RoomMaterial extends THREE.MeshLambertMaterial {
  constructor(o = {}, kit = {}){
    super(); this.toneMapped = false; this.dithering = true; this.kit = kit; this.userData.room = true; this.setValues(o);
    this.onBeforeCompile = sh => {
      const d = Object.entries(this.kit).filter(([, v]) => v).map(([k, v]) => `#define KIT_${k} ${v === true ? 1 : v}\n`).join('') + (this.kit.SHELL ? `#define LM_W ${LM.w}.\n#define LM_H ${LM.h}.\n#define LM_NX ${LM.nx}.\n#define LM_NY ${LM.ny}.\n#define LM_NZ ${LM.nz}.\n` : '');
      Object.assign(sh.uniforms, { uNight:light.night, uTime:light.time, uWind:light.wind, uLmDay:light.lmDay, uLmNight:light.lmNight, uUp0:light.up0, uDn0:light.dn0, uUp1:light.up1, uDn1:light.dn1, uSky0:light.sky0, uSky1:light.sky1 });
      sh.vertexShader = d + sh.vertexShader.replace('#include <common>', '#include <common>' + VERT_PARS).replace('#include <project_vertex>', VERT);
      sh.fragmentShader = d + sh.fragmentShader.replace('#include <lights_pars_begin>', '#include <lights_pars_begin>').replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>' + FRAG_PARS)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + (this.vertexColors ? 'diffuseColor.rgb *= vColor.rgb;\n' : ''))      // (stored as square roots, so dark colours keep their steps)
        .replace('#include <lights_lambert_fragment>', '').replace('#include <lights_fragment_begin>', LIGHTS).replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '')
        .replace('#include <opaque_fragment>', 'outgoingLight = shoulder(outgoingLight);\n#include <opaque_fragment>');
    };
  }
  customProgramCacheKey(){ return 'room' + JSON.stringify(this.kit) + (this.vertexColors ? 'c' : ''); }
  copy(s){ super.copy(s); this.kit = { ...s.kit }; return this; }
}

/* ---------- textures the models share ---------- */
function canvas(w, h, draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// wood: long soft grain with a few darker streaks and the odd knot, near white so each piece keeps its own colour
function woodTex(rand){ return canvas(1024, 512, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); const wob = (x, k) => 5*Math.sin(x/w*Math.PI*2 + k) + 3*Math.sin(x/w*Math.PI*4 + k*2.3) + 1.5*Math.sin(x/w*Math.PI*10 + k*3.1);
  const line = (y, k, lw, a) => { g.strokeStyle = `rgba(96,46,14,${a})`; g.lineWidth = lw; g.beginPath(); for (let x = -8; x <= w + 8; x += 16) x < 0 ? g.moveTo(x, y + wob(x, k)) : g.lineTo(x, y + wob(x, k)); g.stroke(); };
  for (let i = 0; i < 7; i++) line(rand()*h, rand()*6, 26 + rand()*50, .05);
  for (let i = 0; i < 120; i++) line(rand()*h, i*.05 + rand()*.6, .8 + rand()*2.2, .05 + rand()*.13);
  for (let i = 0; i < 260; i++){ g.fillStyle = `rgba(80,36,10,${.08 + rand()*.12})`; g.fillRect(rand()*w, rand()*h, 10 + rand()*46, 1.2); } }); }
// blue and cream tiles, like the rug
function tileTex(rand){ return canvas(1024, 512, (g, w, h) => { const s = 128; for (let j = 0; j < h/s; j++) for (let i = 0; i < w/s; i++){ const x = i*s, y = j*s, k = (i + j)%2, c = k ? '#f5f6f7' : '#5f7690', o = k ? '#5f7690' : '#f5f6f7';
  g.fillStyle = '#b3bfcc'; g.fillRect(x, y, s, s); g.fillStyle = c; g.beginPath(); g.roundRect(x + 3, y + 3, s - 6, s - 6, 7); g.fill(); const sh = g.createLinearGradient(x, y, x + s, y + s); sh.addColorStop(0, `rgba(255,255,255,${.1 + rand()*.08})`); sh.addColorStop(1, 'rgba(0,0,0,.07)'); g.fillStyle = sh; g.fill();
  g.strokeStyle = o; g.fillStyle = o; g.lineWidth = 7; const cx = x + s/2, cy = y + s/2; if (k){ g.beginPath(); g.arc(cx, cy, 34, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, 14, 0, 7); g.fill(); for (const [a, b] of [[0,0],[1,0],[0,1],[1,1]]){ g.beginPath(); g.moveTo(x + 3 + a*(s - 6), y + 3 + b*(s - 6)); g.arc(x + 3 + a*(s - 6), y + 3 + b*(s - 6), 22, [0, Math.PI/2, -Math.PI/2, Math.PI][a + 2*b], [Math.PI/2, Math.PI, 0, Math.PI*1.5][a + 2*b]); g.fill(); } }
  else { for (let a = 0; a < 4; a++){ g.save(); g.translate(cx, cy); g.rotate(a*Math.PI/2); g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(20, -26, 0, -50); g.quadraticCurveTo(-20, -26, 0, -4); g.fill(); g.restore(); } g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill(); } } }); }
// the adire rug: indigo cloth, resist-dyed in cream
function rugTex(rand, small){ const S = small ? 1024 : 1536; return canvas(S, S*.738|0, (g, W, H) => { g.scale(W/1536, W/1536); const w = 1536, h = 1134; g.fillStyle = '#2b3744'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 240; i++){ g.fillStyle = `rgba(${rand() < .5 ? '14,26,62' : '86,120,186'},${rand()*.09})`; g.beginPath(); g.ellipse(rand()*w, rand()*h, 30 + rand()*110, 20 + rand()*70, rand()*3, 0, 7); g.fill(); }
  const ink = a => `rgba(245,246,247,${a})`, nx = 6, ny = 4, m = 104, cw = (w - 2*m)/nx, ch = (h - 2*m)/ny; g.lineCap = 'round';
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++){ const cx = m + (i + .5)*cw, cy = m + (j + .5)*ch, k = (i*2 + j)%4, R = Math.min(cw, ch)*.42; g.save(); g.translate(cx, cy); g.strokeStyle = ink(.92); g.fillStyle = ink(.92);
    if (k === 0) for (let r = 12; r < R; r += 17){ const n = Math.round(r*.55); for (let a = 0; a < n; a++){ g.beginPath(); g.arc(Math.cos(a/n*6.283)*r, Math.sin(a/n*6.283)*r, 4.2 + rand()*1.6, 0, 7); g.fill(); } }
    else if (k === 1) for (let a = 0; a < 8; a++){ g.save(); g.rotate(a*Math.PI/4); g.beginPath(); g.moveTo(0, 12); g.quadraticCurveTo(26, R*.55, 0, R); g.quadraticCurveTo(-26, R*.55, 0, 12); g.lineWidth = 5; g.stroke(); g.beginPath(); g.arc(0, R*.55, 5, 0, 7); g.fill(); g.restore(); }
    else if (k === 2){ g.lineWidth = 7; for (let y = -2; y <= 2; y++){ g.beginPath(); for (let x = -R; x <= R; x += 8) x === -R ? g.moveTo(x, y*R*.4 + Math.sin(x*.075)*9) : g.lineTo(x, y*R*.4 + Math.sin(x*.075)*9); g.stroke(); } }
    else { g.lineWidth = 6; for (let q = 0; q < 4; q++){ const s = R*(1 - q*.24); g.beginPath(); g.moveTo(0, -s); g.lineTo(s, 0); g.lineTo(0, s); g.lineTo(-s, 0); g.closePath(); g.stroke(); } }
    g.restore(); }
  g.strokeStyle = ink(.35); g.lineWidth = 3; for (let i = 1; i < nx; i++){ g.beginPath(); g.moveTo(m + i*cw, m); g.lineTo(m + i*cw, h - m); g.stroke(); } for (let j = 1; j < ny; j++){ g.beginPath(); g.moveTo(m, m + j*ch); g.lineTo(w - m, m + j*ch); g.stroke(); }
  g.strokeStyle = '#ff7a59'; g.lineWidth = 13; g.strokeRect(34, 34, w - 68, h - 68); g.strokeStyle = ink(.95); g.lineWidth = 5; g.strokeRect(58, 58, w - 116, h - 116); g.fillStyle = ink(.95); for (let x = 84; x < w - 70; x += 27.4){ g.beginPath(); g.arc(x, 82, 5, 0, 7); g.arc(x, h - 82, 5, 0, 7); g.fill(); } for (let y = 84; y < h - 70; y += 27.6){ g.beginPath(); g.arc(82, y, 5, 0, 7); g.arc(w - 82, y, 5, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(14,20,26,.13)'; for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 1.6); g.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < w; x += 5) g.fillRect(x, 0, 1.6, h); }); }

/* ---------- the packed file ---------- */
async function bytes(url){ const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const b = Uint8Array.from(atob((await r.json()).data), c => c.charCodeAt(0)).buffer, m = new Uint8Array(b, 0, 2);
  return m[0] === 31 && m[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }
const ARR = { 5120:Int8Array, 5121:Uint8Array, 5123:Uint16Array, 5125:Uint32Array, 5126:Float32Array }, N = { SCALAR:1, VEC2:2, VEC3:3, VEC4:4 };
function image(url){ return new THREE.TextureLoader().loadAsync(url).then(t => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; return t; }); }

export async function loadKit(base, { rand, LITE }){
  const [buf, d, n] = await Promise.all([bytes(base + 'room-kit.json'), image(base + 'room-day.webp'), image(base + 'room-night.webp')]);
  light.lmDay.value = d; light.lmNight.value = n;
  const dv = new DataView(buf), jl = dv.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), o0 = 28 + jl; LM = g.extras.lightmap;
  // each column is stored as steps from the value before, low bytes first and then high bytes: add them back up
  const acc = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = ARR[a.componentType], B = T.BYTES_PER_ELEMENT, s = (v.byteStride || 0)/B || N[a.type], n = a.count, src = new Uint8Array(buf, o0 + v.byteOffset, v.byteLength), out = new T(n*s);
    for (let c = 0, p = 0; c < s; c++, p += n*B) for (let i = 0, x = 0; i < n; i++){ let z = 0; for (let k = 0; k < B; k++) z += src[p + k*n + i]*2**(8*k); x += z%2 ? -(z + 1)/2 : z/2; out[i*s + c] = x; }
    return { a:out, s, n }; };
  const maps = { wood:woodTex(rand), tile:tileTex(rand), rug:rugTex(rand, LITE) }, mats = new Map();
  const material = (m, kind) => { const k = m + kind; if (!mats.has(k)) mats.set(k, new RoomMaterial({ vertexColors:true, ...(maps[m] ? { map:maps[m] } : {}), ...(m === 'leaf' || m === 'cloth' || m === 'shade' ? { side:THREE.DoubleSide } : {}) }, { [kind]:true, LEAF:m === 'leaf' })); return mats.get(k); };
  const geos = {};
  g.nodes.forEach(nd => { const { translation:t, scale:[s] } = nd; geos[nd.name] = g.meshes[nd.mesh].primitives.map(p => {
    const geo = new THREE.BufferGeometry(), A = p.attributes, q = acc(A.POSITION), P = new Float32Array(q.n*3); for (let i = 0; i < q.n; i++) for (let k = 0; k < 3; k++) P[i*3 + k] = q.a[i*q.s + k]*s + t[k];
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); const put = (to, from, norm = true) => { if (A[from] !== undefined){ const x = acc(A[from]); geo.setAttribute(to, new THREE.BufferAttribute(x.a, x.s, norm)); } };
    put('normal', 'NORMAL'); put('color', 'COLOR_0'); if (geo.attributes.color) recolour(nd.name, g.materials[p.material].name, geo.attributes.color); if (A.TEXCOORD_0 !== undefined){ const x = acc(A.TEXCOORD_0); geo.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(x.a, u => u/1024), 2)); } put('aDay', '_DAY'); put('aNight', '_NIGHT'); geo.setIndex(new THREE.BufferAttribute(acc(p.indices).a, 1));
    return { geo, m:g.materials[p.material].name, kind:A._NIGHT !== undefined ? 'BAKED' : 'AO' }; }); });
  // a named model as a group of meshes (they share geometry, so asking twice is cheap)
  const get = (name, { cast = true, own = false } = {}) => { const G = new THREE.Group(); G.name = name; for (const { geo, m, kind } of geos[name]){ const mt = material(m, kind), o = new THREE.Mesh(geo, own ? mt.clone() : mt); o.castShadow = cast; o.receiveShadow = true; o.userData.keep = true; G.add(o); } return G; };
  return { get, maps, has:n => n in geos };
}
