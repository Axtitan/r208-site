/* Unpacks the Room's models. Nothing here touches the page, so it can run in a worker (room-kit-worker.js) while the page
   gets on with the rest, or on the page itself where there are no workers. */
import { recolour } from './room-skin.js';

const ARR = { 5120:Int8Array, 5121:Uint8Array, 5123:Uint16Array, 5125:Uint32Array, 5126:Float32Array }, N = { SCALAR:1, VEC2:2, VEC3:3, VEC4:4 };

/* one shape with every corner that is stored twice made one, and smooth normals: what an ink line round it needs. (Positions within a tenth of a millimetre are the same place) */
export function weld(P, ix){
  const n = P.length/3, to = new Uint32Array(n), at = new Map(), p = [];
  for (let i=0;i<n;i++){ const x = P[i*3], y = P[i*3+1], z = P[i*3+2], k = ((Math.round(x*1e4) + 65536)*131072 + Math.round(y*1e4) + 65536)*131072 + Math.round(z*1e4) + 65536;
    let j = at.get(k); if (j === undefined){ at.set(k, j = p.length/3); p.push(x, y, z); } to[i] = j; }
  const m = p.length/3, c = ix ? ix.length : n, I = m > 65535 ? new Uint32Array(c) : new Uint16Array(c), S = new Float32Array(m*3), Q = new Float32Array(p);
  for (let i=0;i<c;i++) I[i] = to[ix ? ix[i] : i];
  for (let i=0;i<c;i+=3){ const a = I[i]*3, b = I[i+1]*3, d = I[i+2]*3, ux = Q[d] - Q[b], uy = Q[d+1] - Q[b+1], uz = Q[d+2] - Q[b+2], vx = Q[a] - Q[b], vy = Q[a+1] - Q[b+1], vz = Q[a+2] - Q[b+2],
      nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
    for (const q of [a, b, d]){ S[q] += nx; S[q+1] += ny; S[q+2] += nz; } }
  for (let i=0;i<m*3;i+=3){ const l = Math.hypot(S[i], S[i+1], S[i+2]) || 1; S[i] /= l; S[i+1] /= l; S[i+2] /= l; }
  return { p:Q, n:S, i:I };
}

async function bytes(url){ const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const b = await r.arrayBuffer(), m = new Uint8Array(b, 0, 2);
  return m[0] === 31 && m[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }

export async function decode(url){
  const buf = await bytes(url), dv = new DataView(buf), jl = dv.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), o0 = 28 + jl;
  // each column is stored as steps from the value before, low bytes first and then high bytes: add them back up
  const acc = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = ARR[a.componentType], B = T.BYTES_PER_ELEMENT, s = (v.byteStride || 0)/B || N[a.type], n = a.count, src = new Uint8Array(buf, o0 + v.byteOffset, v.byteLength), out = new T(n*s);
    for (let c = 0, p = 0; c < s; c++, p += n*B) for (let i = 0, x = 0; i < n; i++){ let z = 0; for (let k = 0; k < B; k++) z += src[p + k*n + i]*2**(8*k); x += z%2 ? -(z + 1)/2 : z/2; out[i*s + c] = x; }
    return { a:out, s, n }; };
  const models = {}, moved = [];
  for (const nd of g.nodes){ const { translation:t, scale:[s] } = nd; models[nd.name] = g.meshes[nd.mesh].primitives.map(p => {
    const A = p.attributes, q = acc(A.POSITION), P = new Float32Array(q.n*3), m = g.materials[p.material].name, at = {}; for (let i = 0; i < q.n; i++) for (let k = 0; k < 3; k++) P[i*3 + k] = q.a[i*q.s + k]*s + t[k];
    const put = (to, from) => { if (A[from] !== undefined){ const x = acc(A[from]); at[to] = { a:x.a, s:x.s, norm:true }; } };
    put('normal', 'NORMAL'); put('color', 'COLOR_0'); if (at.color) recolour(nd.name, m, { array:at.color.a, itemSize:at.color.s });
    if (A.TEXCOORD_0 !== undefined) at.uv = { a:Float32Array.from(acc(A.TEXCOORD_0).a, u => u/1024), s:2, norm:false };
    put('aDay', '_DAY'); put('aNight', '_NIGHT'); const ix = acc(p.indices).a, ink = m === 'leaf' ? null : weld(P, ix);
    moved.push(P.buffer, ix.buffer, ...Object.values(at).map(x => x.a.buffer)); if (ink) moved.push(ink.p.buffer, ink.n.buffer, ink.i.buffer);
    return { P, at, ix, m, ink, kind:A._NIGHT !== undefined ? 'BAKED' : 'AO' }; }); }
  return { models, lightmap:g.extras.lightmap, moved };
}
