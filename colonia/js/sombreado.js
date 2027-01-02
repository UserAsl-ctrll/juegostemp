// Los programas de la tarjeta gráfica. Todos hablan en casillas «proyectadas»: p = (x, y - z·SUBE).
//   G0 = color entintado · a = cuánto es suelo desnudo          G1 = normal.xy, (altura + 1) / 8
import { SUBE } from './datos.js';
const COMUN = `#version 300 es
precision highp float; precision highp sampler2D; precision mediump sampler2DArray;
const float K = ${SUBE.toFixed(6)};
float alto(float b) { return b * 8. - 1.; }
float prof(float z) { return clamp(1. - (z + 1.) / 8., 0., 1.); }
vec3 normal(vec2 e) { vec2 n = e * 2. - 1.; return vec3(n.x, -n.y, sqrt(max(.04, 1. - dot(n, n)))); }   // y hacia el sur, como el mapa
float luma(vec3 c) { return dot(c, vec3(.3, .55, .15)); }
`;
const AL_CUADRO = `vec2 q = (p - uCam.xy) / uCam.zw; gl_Position = vec4(q.x, -q.y, 0., 1.);`;
const PLANO = COMUN + `layout(location=0) in vec2 a; out vec2 v; void main() { v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

/** Capa 0: la malla del terreno con sus cinco suelos mezclados. */
export const terreno = [COMUN + `
uniform vec4 uCam; layout(location=0) in vec3 aP; layout(location=1) in vec2 aN; layout(location=2) in vec4 aW;
out vec3 vP; out vec2 vN; out vec4 vW; void main() { vP = aP; vN = aN; vW = aW; vec2 p = vec2(aP.x, aP.y - aP.z * K); ${AL_CUADRO} }`, COMUN + `
in vec3 vP; in vec2 vN; in vec4 vW; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform sampler2DArray uSuelo, uRel; uniform sampler2D uRuido, uPisado; uniform vec2 uMapa; uniform vec3 uTh, uTb, uTt, uTr; uniform float uNieve;
struct S { vec3 c; vec2 n; float h; };
S lee(float k, vec2 u) { vec3 r = texture(uRel, vec3(u, k)).rgb; return S(texture(uSuelo, vec3(u, k)).rgb, r.rg * 2. - 1., r.b); }
/** Encima de lo que había, con borde irregular y una línea de tinta en la junta. */
void pon(inout S a, S b, float w, float tinta) { float m = smoothstep(.44, .56, w), f = exp(-pow((w - .5) / .035, 2.)); a.c = mix(a.c, b.c, m) * (1. - tinta * f); a.n = mix(a.n, b.n, m); a.h = mix(a.h, b.h, m); }
void main() {
  vec2 u = vP.xy / 8.; vec4 g = texture(uRuido, vP.xy / 23.), f = texture(uRuido, vP.xy / 5.3); float n = f.r - .5, m = g.g - .5, pis = texture(uPisado, vP.xy / uMapa).r;
  S s = lee(0., u); s.c *= uTh * (1. + m * .55) * mix(vec3(1.), vec3(1.10, 1.0, .82), smoothstep(.45, .8, g.b)); S b = lee(4., u); b.c *= uTb * (1. + m * .3); S t = lee(1., u); t.c *= uTt * (1. + m * .3); S r = lee(2., u); r.c *= uTr * (1.04 + m * .4); S a = lee(3., u); a.c *= uTt;
  s.c = mix(vec3(luma(s.c)), s.c, .86) * .97; pon(s, b, vW.y * .95 + n * .5 + (b.h - .4) * .3, .0); pon(s, a, vW.z * 1.05 + n * .45 + (a.h - .3) * .3, .18); pon(s, t, max(vW.x * 1.25, pis) + n * .42 + (t.h - .4) * .35, .30); 
  float nv = uNieve * smoothstep(.30, .55, f.g * .5 + g.r * .6 + .18 - vW.x * .35 - pis * .3 - s.h * .2); vec3 nieve = vec3(.70, .745, .82) * (.84 + .32 * f.b) * (.92 + .16 * g.r); s.c = mix(s.c, nieve, nv); s.n *= 1. - .6 * nv;
  pon(s, r, vW.w * 1.1 + n * .35 + (r.h - .45) * .5, .5); s.c = mix(s.c, nieve, uNieve * smoothstep(.1, .3, vW.w) * smoothstep(.62, .8, s.h + f.g * .35) * .8);
  float z = vP.z + (s.h - .4) * mix(.12, .5, vW.w); vec2 nn = clamp(vN * vec2(1., -1.) + s.n * .85, -.98, .98);
  s.c *= 1. + .05 * smoothstep(.5, 3.5, vP.z); o0 = vec4(s.c, 1.); o1 = vec4(nn * .5 + .5, (z + 1.) / 8., 1.); gl_FragDepth = prof(z);
}`];

/** Capas 1 y 2: todo lo que sale del atlas. */
export const pieza = [COMUN + `
uniform vec4 uCam; uniform vec2 uAtlas; uniform float uPx; layout(location=0) in vec2 a; layout(location=1) in vec4 aPos; layout(location=2) in vec4 aRect; layout(location=3) in vec4 aPie; layout(location=4) in vec4 aTinte; layout(location=5) in vec4 aMas;
out vec2 vU; flat out vec4 vZ; flat out vec4 vTinte, vMas; out vec2 vP;
void main() { vec2 t = a * .5 + .5; float s = aPos.w, e = aPie.z; vec2 d = vec2((t.x * aRect.z - aPie.x) * e, t.y * aRect.w - aPie.y) / uPx * s; float ca = cos(aPie.w), sa = sin(aPie.w); d = vec2(d.x * ca - d.y * sa, d.x * sa + d.y * ca);
  vU = (aRect.xy + t * aRect.zw) / uAtlas; vZ = vec4(aPos.z, s, e, 0.); vTinte = aTinte; vMas = aMas; vec2 p = vec2(aPos.x, aPos.y - aPos.z * K) + d; vP = p; ${AL_CUADRO} }`, COMUN + `
in vec2 vU, vP; flat in vec4 vZ, vTinte, vMas; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; uniform sampler2D uColor, uRelieve, uRuido; uniform float uAltura;
// vTinte: color de las hojas, nieve · vMas: hasta qué altura se ve (obra), golpe, opacidad, 1 = el tinte vale para toda la pieza
void main() {
  vec4 c = texture(uColor, vU, -.7); if (c.a < .3) discard; vec3 r = texture(uRelieve, vU).rgb; float h = r.b * uAltura * vZ.y, ruido = texture(uRuido, vP / 3.1).r; if (h > vMas.x + (ruido - .5) * .35) discard;
  float hoja = smoothstep(-.005, .07, c.g - max(c.r, c.b)); vec3 k = mix(c.rgb, c.rgb * vTinte.rgb, max(hoja, vMas.w)); vec2 n = r.rg * 2. - 1.; n.x *= vZ.z;
  float nv = vTinte.a * smoothstep(.45, .75, sqrt(max(0., 1. - dot(n, n))) * .7 + n.y * .25 + ruido * .5 - .12) * smoothstep(.05, .3, h) * smoothstep(.08, .3, luma(c.rgb)); k = mix(k, vec3(.72, .765, .84), nv * .82);
  k = mix(k, vec3(1., .86, .72), vMas.y); float z = vZ.x + h, a = c.a * vMas.z; o0 = vec4(k, a); o1 = vec4(n * .5 + .5, (z + 1.) / 8., a); gl_FragDepth = prof(z + .02);
}`];

/** Un trozo de mapa ya pintado, con su profundidad. */
export const trozo = [COMUN + `uniform vec4 uCam, uSitio; layout(location=0) in vec2 a; out vec2 v; void main() { v = vec2(a.x, -a.y) * .5 + .5; vec2 p = uSitio.xy + a * uSitio.zw; ${AL_CUADRO} }`, COMUN + `
in vec2 v; uniform sampler2D u0, u1; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main() { o0 = texture(u0, v, -.7); o1 = texture(u1, v); gl_FragDepth = prof(alto(o1.b)); }`];

/** Sol (o luna) y oclusión: se camina hacia la luz por el mapa de alturas de lo que hay en pantalla. */
export const sombra = [PLANO, COMUN + `
in vec2 v; out vec4 o; uniform sampler2D u1, uRuido; uniform vec4 uCam; uniform vec3 uSol; uniform vec2 uLado;
void main() {
  float z = alto(texture(u1, v).b), z0 = max(z, 0.), j = texture(uRuido, gl_FragCoord.xy / 256.).a, s = 1.; vec2 e = vec2(1., -1.) / (2. * uCam.zw); vec2 d = vec2(uSol.x, uSol.y - uSol.z * K) * e;
  for (int i = 0; i < 22; i++) { float q = (float(i) + .35 + j * .8) / 22., t = .05 + 6.2 * q * q; vec2 w = v + d * t; if (w.x < 0. || w.y < 0. || w.x > 1. || w.y > 1.) break; float sube = alto(texture(u1, w).b) - (z0 + uSol.z * t); if (sube > .05 && sube < 3.2) s = min(s, 1. - smoothstep(.04, .09 + t * .10, sube)); }
  float ao = 0.; for (int i = 0; i < 8; i++) { float a = float(i) * .785 + j * .785, r = i % 2 == 0 ? .22 : .55; float q = alto(texture(u1, v + vec2(cos(a), sin(a)) * r * e).b) - z; ao += clamp(q / r, 0., 1.2) * (1. - smoothstep(1.2, 3., q)); }
  o = vec4(s, clamp(1. - ao / 8. * .95, 0., 1.), 0., 1.);
}`];

/** Una hoguera, antorcha o ventana: luz cálida que también proyecta sombras. */
export const luz = [COMUN + `uniform vec4 uCam; layout(location=0) in vec2 a; layout(location=1) in vec4 aL; layout(location=2) in vec4 aC; flat out vec4 vL, vC; out vec2 v; void main() { vL = aL; vC = aC; vec2 p = vec2(aL.x, aL.y - aL.z * K) + a * aL.w * 1.1; ${AL_CUADRO} v = gl_Position.xy * .5 + .5; }`, COMUN + `
flat in vec4 vL, vC; in vec2 v; out vec4 o; uniform sampler2D u1, uRuido; uniform vec4 uCam; uniform float uRango;
void main() {
  vec3 g = texture(u1, v).rgb; float z = max(alto(g.b), 0.); vec2 p = vec2((v.x * 2. - 1.) * uCam.z, -(v.y * 2. - 1.) * uCam.w) + uCam.xy; vec3 P = vec3(p.x, p.y + z * K, z), L = vL.xyz - P; float d = length(L); if (d > vL.w) discard;
  float j = texture(uRuido, gl_FragCoord.xy / 256.).a, s = 1.; for (int i = 1; i < 9; i++) { float t = (float(i) - j * .9) / 9.; vec3 Q = P + L * t; if (length(vL.xyz - Q) < .6) break; vec2 w = (vec2(Q.x, Q.y - Q.z * K) - uCam.xy) / uCam.zw; float q = alto(texture(u1, vec2(w.x, -w.y) * .5 + .5).b) - Q.z; if (q > .1 && q < 2.6) s -= .30; }
  float k = 1. - d / vL.w, n = dot(normal(g.rg), L / max(d, .01)); o = vec4(vC.rgb * vC.a * k * k * (.35 + .65 * k) * max(0., n * .72 + .28) * mix(.12, 1., max(s, 0.)) * uRango, 1.);
}`];

/** Capa 3: junta todo con una sola luz y una sola mano. */
export const final = [PLANO, COMUN + `
in vec2 v; out vec4 o; uniform sampler2D u0, u1, uSombra, uLuz, uRuido, uVisto, uMarca; uniform vec4 uCam; uniform vec2 uMapa, uPix, uZona; uniform vec3 uSol, uCSol, uCCielo, uClara, uHonda, uCNiebla; uniform float uT, uNoche, uRango, uRejilla, uObra, uNiebla;
vec4 R(vec2 p) { return texture(uRuido, p); }
void main() {
  vec2 w = (v - .5) * uZona + .5; vec4 a = texture(u0, w), b = texture(u1, w); float z = alto(b.b); vec2 p = vec2(w.x * 2. - 1., 1. - w.y * 2.) * uCam.zw + uCam.xy; vec3 N = normal(b.rg); vec2 P = vec2(p.x, p.y + max(z, 0.) * K); vec3 c = a.rgb; vec2 ss = 1.1 / vec2(textureSize(uSombra, 0)); vec4 sm = (texture(uSombra, w + ss * vec2(.5, .25)) + texture(uSombra, w + ss * vec2(-.25, .5)) + texture(uSombra, w + ss * vec2(-.5, -.25)) + texture(uSombra, w + ss * vec2(.25, -.5))) * .25; float s = sm.r, ao = sm.g, px = 2. * uCam.w / uPix.y;
  // contorno: línea oscura donde algo se alza sobre lo que tiene detrás, y el trazo fino de cada pieza, subrayado
  vec2 e1 = 1.15 / vec2(textureSize(u0, 0)) * max(1., .016 / px); vec3 suma = vec3(0.); float salto = 0.; for (int i = 0; i < 4; i++) { vec2 k = w + e1 * (i == 0 ? vec2(1., 0.) : i == 1 ? vec2(-1., 0.) : i == 2 ? vec2(0., 1.) : vec2(0., -1.)); suma += texture(u0, k).rgb; salto = max(salto, alto(texture(u1, k).b) - z); }
  c = max(c + (c - suma * .25) * 1.05, c * .35); float con = smoothstep(.10, .34, salto) * (.55 + .5 * R(P / 2.3).r); c = mix(c, vec3(.085, .052, .048), con * .78);
  vec3 luces = texture(uLuz, w).rgb / uRango; float brillo = 0.;
  // agua: el lecho se ve por transparencia; ondas a plumilla, espuma en la orilla
  float h = -z; if (h > 0.) {
    float d = smoothstep(.02, .8, h); vec2 f = P + vec2(.13, -.42) * uT * .35; vec4 n1 = R(f / 7.), n2 = R(vec2(P.x / 3.1, P.y / 9.) + vec2(.01, -.055) * uT); vec3 agua = mix(uClara, uHonda, clamp(d * 1.15 + (n1.g - .5) * .45, 0., 1.)); c = mix(c * vec3(.62, .82, .84), agua, clamp(.42 + d * .75, 0., .96));
    float o1_ = abs(n2.r - .5 + (n1.b - .5) * .3), raya = smoothstep(.028, .008, o1_) * smoothstep(.45, .62, n1.r) * smoothstep(.12, .4, h); c = mix(c, uHonda * .55, raya * .55); float cl = smoothstep(.022, .006, abs(n2.r - .56 + (n1.b - .5) * .3)) * smoothstep(.45, .62, n1.r) * smoothstep(.1, .3, h); c = mix(c, vec3(.86, .95, .94), cl * .5);
    float esp = smoothstep(.15, .03, h + (n2.g - .5) * .22 + .03 * sin(uT * 1.1 + P.x * 2.)); c = mix(c, vec3(.88, .94, .92), esp * .62); N = normalize(vec3((n1.rg - .5) * .5, 1.)); brillo = pow(max(0., dot(N, normalize(uSol + vec3(0., 0., 1.)))), 60.) * .12; ao = mix(ao, 1., .7); }
  float linea = smoothstep(px * 2.6, px * .6, abs(z + .012) / max(.25, fwidth(z) / px)) * step(abs(z), .2) * smoothstep(.16, .07, fwidth(z)); c = mix(c, vec3(.10, .07, .07), linea * .55 * a.a);
  // luz: sol con sombra, cielo con oclusión y fuego; en escalones, como una mano de pintura
  float dif = max(0., dot(N, uSol)); dif = mix(dif, smoothstep(.15, .85, dif), .45); vec3 L = uCCielo * (.34 + .66 * ao) * (.72 + .28 * N.z) + uCSol * dif * s + luces * (.6 + .4 * ao); float q = max(luma(L), .001), e = log2(q) * 2.6, fe = fract(e); L *= mix(1., exp2((floor(e) + smoothstep(.25, .75, fe) + .0) / 2.6) / q, .5); c = c * L + brillo * s * uCSol;
  // sombra rayada a plumilla, solo de día
  float osc = (1. - s) * (1. - uNoche), ray = fract((p.x + p.y * .8) * 3.4 + (R(p / 9.).r - .5) * 2.2); c *= 1. - osc * .26 * smoothstep(.20, .06, abs(ray - .5)) * smoothstep(.35, .6, R(p / 4.).b) * step(-.02, z); c = mix(c, c * vec3(.90, .88, 1.08), osc * .6);
  // cuadrícula táctica, y casillas libres u ocupadas al construir
  vec2 g = abs(fract(P) - .5); float cu = smoothstep(.5 - px * 1.3, .5 - px * .2, max(g.x, g.y)) * (.45 + .8 * R(P / 3.).g) * a.a; c = mix(c, mix(vec3(.08, .05, .05), vec3(.75, .8, .95), uNoche), cu * uRejilla); if (uObra > 0.) { vec2 m = texelFetch(uMarca, ivec2(P), 0).rg; c = mix(c, m.g > .5 ? vec3(.95, .82, .42) : m.r > .5 ? vec3(.45, .85, .45) : vec3(.75, .25, .2), (m.r > .5 ? .13 : .20) * uObra * a.a); }
  // tono: sombras malva, luces cálidas
  c = c * (1. + c * .10) / (1. + c * .42) * 1.34; float l = luma(c); c = l + (c - l) * mix(.84, .66, uNoche); c += smoothstep(.45, 0., l) * mix(vec3(.018, .004, .028), vec3(.0, .006, .026), uNoche) + smoothstep(.45, 1., l) * vec3(.022, .01, -.025);
  // niebla baja que se arrastra por el agua y los bordes
  vec2 m = min(P, uMapa - P); float bn = smoothstep(4.5, 0., min(m.x, m.y)), nb = R(p / 17. + uT * vec2(.0045, .0021)).g * .6 + R(p / 8. - uT * vec2(.006, .002)).r * .4; float ni = smoothstep(.42, .74, nb) * (uNiebla * (.25 + .75 * smoothstep(.6, -.3, z)) + bn * .8); c = mix(c, uCNiebla * (uCCielo * .9 + uCSol * .45 + luces * .5), clamp(ni, 0., .82));
  // lo que nadie ha pisado sigue en papel, con el boceto a tinta
  vec4 r1 = R(p / 6.), r2 = R(p / 1.7); float vi = texture(uVisto, P / uMapa).r + (r1.r - .5) * .55 + (r2.g - .5) * .16, mk = smoothstep(.40, .52, vi); if (mk < 1.) { float gr = luma(a.rgb), t = linea * .7 + smoothstep(.34, .10, gr) * .7; vec3 pa = vec3(.80, .71, .55) * (.84 + .30 * r1.g) * (.95 + .1 * r2.r); pa = mix(pa, vec3(.30, .20, .14), clamp(t, 0., 1.) * smoothstep(-.35, .45, vi) * .62); pa *= 1. - .35 * smoothstep(.16, .0, abs(vi - .40)); pa *= mix(1., .40, uNoche) * mix(vec3(1.), vec3(.82, .9, 1.2), uNoche); c = mix(pa, c, mk); }
  c *= 1. - .30 * smoothstep(.45, .95, length((v - .5) * vec2(1.05, 1.))); c *= .965 + .07 * R(gl_FragCoord.xy / 256.).a; o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 1.06)), 1.);
}`];

/** Profundidad (blanco = más cerca de la cámara) o normales (X a la derecha, Y hacia arriba, Z hacia la cámara). */
export const mapas = [PLANO, COMUN + `
in vec2 v; out vec4 o; uniform sampler2D u1; uniform vec2 uZona, uZ; uniform float uCual;
void main() { vec3 g = texture(u1, (v - .5) * uZona + .5).rgb; if (uCual < .5) { o = vec4(vec3(clamp((alto(g.b) - uZ.x) / (uZ.y - uZ.x), 0., 1.)), 1.); return; } vec2 n = g.rg * 2. - 1.; o = vec4(normalize(vec3(n, sqrt(max(.02, 1. - dot(n, n))))) * .5 + .5, 1.); }`];

/** Fuego, humo, chispas, polvo y hojas. */
export const efecto = [COMUN + `uniform vec4 uCam; layout(location=0) in vec2 a; layout(location=1) in vec4 aP; layout(location=2) in vec4 aQ; layout(location=3) in vec4 aC; out vec2 v, w; flat out vec4 vQ, vC; flat out float vz; void main() { v = a; vQ = aQ; vC = aC; vz = aP.z; float ca = cos(aQ.z), sa = sin(aQ.z); vec2 d = a * aP.w * (aQ.x < .5 ? vec2(.62, 1.) : vec2(1.)); d = vec2(d.x * ca - d.y * sa, d.x * sa + d.y * ca); vec2 p = vec2(aP.x, aP.y - aP.z * K) + d; if (aQ.x < .5) p.y -= aP.w * .72; ${AL_CUADRO} w = gl_Position.xy * .5 + .5; }`, COMUN + `
in vec2 v, w; flat in vec4 vQ, vC; flat in float vz; out vec4 o; uniform sampler2D u1, uRuido; uniform float uT; uniform vec2 uZona;
// vQ: clase (0 fuego, 1 resplandor, 2 humo, 3 mota, 4 hoja), azar, giro, opacidad
void main() {
  float tapa = smoothstep(.9, .2, alto(texture(u1, w).b) - vz), r = length(v);
  if (vQ.x < .5) { float y = v.y * -.5 + .5, n = texture(uRuido, vec2(v.x * .22 + vQ.y, y * .2 + uT * .55 + vQ.y)).r - .5, n2 = texture(uRuido, vec2(v.x * .5 - vQ.y, y * .42 + uT * .9)).g - .5; y = 1. - (v.y * .5 + .5); float an = (.62 * pow(max(0., 1. - y), .75) * smoothstep(-.05, .16, y) + .02); float d = an - abs(v.x + (n * 1.3 + n2 * .5) * y * 1.1) + n2 * .16 * y; float f = smoothstep(.0, .05, d); if (f < .02) discard; vec3 c = mix(vec3(.50, .09, .03), vec3(.95, .36, .06), smoothstep(.03, .10, d)); c = mix(c, vec3(1., .74, .22), smoothstep(.12, .24, d)); c = mix(c, vec3(1., .96, .72), smoothstep(.27, .42, d)); o = vec4(c, f * tapa * vQ.w); }
  else if (vQ.x < 1.5) { float k = max(0., 1. - r); o = vec4(vC.rgb, k * k * vC.a * vQ.w); }
  else if (vQ.x < 2.5) { float n = texture(uRuido, v * .16 + vQ.y + uT * .012).g; float k = smoothstep(1., .25, r + (n - .5) * 1.1); o = vec4(vC.rgb * (.8 + .5 * n), k * vC.a * vQ.w * tapa); }
  else if (vQ.x < 3.5) { o = vec4(vC.rgb, smoothstep(1., .5, r) * vQ.w * tapa); }
  else { float k = smoothstep(.95, .8, abs(v.y) * 1.6 + v.x * v.x); o = vec4(mix(vC.rgb, vec3(.1, .07, .05), smoothstep(.55, .9, abs(v.y) * 1.6 + v.x * v.x) * .8), k * vQ.w * tapa); }
}`];
