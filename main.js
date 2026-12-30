import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { yeniBinaKur } from './yeni.js';
import { katGeometrisi, planArac } from './planbina.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* ---------- Ölçüler (metre) ----------
   Eksenler: +Z = Muharrem Candaş Sk. (ön cephe), +X = 1997. Sk. (yan cephe).
   Plan: "Zemin ve Normal Katlar Tavanı Kalıp Planı" (scan086): kitle 17,61 m,
   iki yanda 1,50 m çıkma, önde 1,50 m. Kotlar mimari projeden: zemin 3,10 m,
   üst 6 kat toplam 15,80 m (kat ≈ 2,63 m), çatı döşemesi +18,90 m. */
/* kotlar mimari projeden: 1. kat +3,10, üst 6 kat toplam 15,80 m (çatı döşemesi +18,90) */
const W = 20.6, D = 22.4, ZEMIN = 3.1, BUGUN = 18.9, N = 6, CIKMA = 1.5;
const KAT = (BUGUN - ZEMIN) / N;
const X0 = W / 2, Z0 = D / 2;
const TEPE = BUGUN;
/* Ön cepheye rapor fotoğrafı giydirilir. Kapalı; denemek için adrese ?foto=1 ekleyin. */
const FOTO = false || new URLSearchParams(location.search).get('foto') === '1';

/* ---------- Dokular (kodla üretilir; dış görsel yok) ---------- */
let tohum = 7;
const rast = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
function doku(boy, ciz) {
  const cv = document.createElement('canvas'); cv.width = cv.height = boy;
  ciz(cv.getContext('2d'), boy);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function benek(x, b, n, a) {
  for (let i = 0; i < n; i++) {
    const v = rast() < .5 ? 0 : 255;
    x.fillStyle = `rgba(${v},${v},${v},${rast() * a})`;
    x.fillRect(rast() * b, rast() * b, 1 + rast() * 2, 1 + rast() * 2);
  }
}
/* sıva: ince pürüz, bulutsu leke ve yağmur akıntısı */
const sivaDoku = doku(1024, (x, b) => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, b, b);
  for (let i = 0; i < 160; i++) {
    const cx = rast() * b, cy = rast() * b, r = 30 + rast() * 110, g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(120,100,70,${.03 + rast() * .05})`); g.addColorStop(1, 'rgba(120,100,70,0)');
    x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 90; i++) {
    const cx = rast() * b, cy = rast() * b, h = 60 + rast() * 240, g = x.createLinearGradient(0, cy, 0, cy + h);
    g.addColorStop(0, `rgba(90,75,55,${.04 + rast() * .07})`); g.addColorStop(1, 'rgba(90,75,55,0)');
    x.fillStyle = g; x.fillRect(cx, cy, 2 + rast() * 7, h);
  }
  benek(x, b, 26000, .1);
});
const puruz = doku(512, (x, b) => { x.fillStyle = '#eee'; x.fillRect(0, 0, b, b); benek(x, b, 14000, .16); });
/* parke taşı */
const parke = doku(512, (x, b) => {
  x.fillStyle = '#6f6a66'; x.fillRect(0, 0, b, b);
  const w = 64, h = 32;
  for (let j = 0; j < b / h; j++) for (let i = -1; i < b / w; i++) {
    const v = 150 + rast() * 60;
    x.fillStyle = `rgb(${v},${v - 6},${v - 12})`;
    x.fillRect(i * w + (j % 2) * 32 + 2, j * h + 2, w - 3, h - 3);
  }
  benek(x, b, 6000, .15);
});
/* kiremit sıraları */
const kiremitDoku = doku(512, (x, b) => {
  const w = 40, h = 51.2;
  x.fillStyle = '#8c4330'; x.fillRect(0, 0, b, b);
  for (let j = 0; j < b / h; j++) for (let i = 0; i < b / w + 1; i++) {
    const g = x.createLinearGradient(i * w, 0, i * w + w, 0), t = rast() * 40;
    g.addColorStop(0, `rgb(${120 + t},${55 + t / 3},40)`); g.addColorStop(.5, `rgb(${190 + t},${100 + t / 2},70)`); g.addColorStop(1, `rgb(${115 + t},${52 + t / 3},38)`);
    x.fillStyle = g; x.fillRect(i * w + 1, j * h, w - 2, h - 5);
  }
  benek(x, b, 9000, .18);
});
const tuglaDoku = doku(256, (x, b) => {
  x.fillStyle = '#cbbfae'; x.fillRect(0, 0, b, b);
  for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
    const t = rast() * 30;
    x.fillStyle = `rgb(${150 + t},${70 + t / 2},55)`; x.fillRect(i * 64 + (j % 2) * 32 + 3, j * 32 + 3, 58, 26);
  }
});

/* ---------- Malzeme ve parça biriktirme ---------- */
const M = {};
const mat = (ad, renk, ek = {}, olcek = 2) => {
  M[ad] = new THREE.MeshStandardMaterial({ color: renk, roughness: .85, ...ek });
  M[ad].userData.olcek = olcek;
  return M[ad];
};
mat('siva', 0xe6c592, { map: puruz }, 3); mat('hardal', 0xb6872b, { map: puruz }, 3);
mat('beyaz', 0xf1efe8, { roughness: .6 }); mat('sivaGri', 0xc9c2b6, { map: puruz }, 3);
mat('cam', 0x7f97ab, { roughness: .04, metalness: .9 }); mat('koyucam', 0x45566a, { roughness: .05, metalness: .9 });
mat('perde', 0xe9e2d4, { roughness: 1 }); mat('perde2', 0xc9b79a, { roughness: 1 });
mat('panjur', 0xddd8ca, { roughness: .7 }); mat('kahve', 0x6b5138); mat('metal', 0x26282b, { roughness: .45, metalness: .4 });
mat('kiremit', 0xffffff, { map: kiremitDoku, side: THREE.DoubleSide }, 2);
mat('tugla', 0xffffff, { map: tuglaDoku }, 1); mat('asfalt', 0x8d8c8a, { map: parke }, 3);
mat('kaldirim', 0xd8d0c4, { map: parke }, 2); mat('zemin', 0xa59c8c, { map: puruz }, 4);
mat('toprak', 0xb6a68c, { map: puruz }, 3); mat('govde', 0x6e5540, { map: puruz }, 1);
mat('komsu', 0xe4e0d8, { map: puruz }, 4); mat('komsu2', 0xf0efec, { map: puruz }, 4);
mat('komsu3', 0xcbb4a0, { map: puruz }, 4); mat('kirmizi', 0xc23b30); mat('mavi', 0x2d4f8e, { roughness: .3, metalness: .5 });
mat('gri', 0x9a9ea3, { roughness: .35, metalness: .6 }); mat('dukkan', 0x35393f);

const yigin = new Map();
let onek = '';                 /* "karsi:" parçaları ön cephe görünümünde gizlenir */
function ekle(ad, geo) {
  if (FOTO) {
    geo.computeBoundingBox();
    const b = geo.boundingBox, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    if (cz > Z0 - .02 && cz < Z0 + 1 && Math.abs(cx) < X0 + .1 && b.min.y > ZEMIN - .2 && b.max.y < TEPE + .8) return;
  }
  ad = onek + ad;
  if (!yigin.has(ad)) yigin.set(ad, []);
  yigin.get(ad).push(geo.index ? geo.toNonIndexed() : geo);
}
function kutu(ad, x, y, z, w, h, d, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  ekle(ad, g);
}

/* Cephe koordinatı: s = dışarıdan bakınca soldan mesafe, o = cepheden dışarı. */
function cephe(ox, oz, rx, rz, nx, nz) {
  const ry = Math.atan2(nx, nz);
  const nokta = (s, o) => [ox + rx * s + nx * o, oz + rz * s + nz * o];
  return {
    nokta,
    kutu(ad, s, y, o, w, h, d) { const [x, z] = nokta(s, o); kutu(ad, x, y, z, w, h, d, ry); },
    ry,
  };
}
const ON = cephe(-X0, Z0, 1, 0, 0, 1);
const KUZEY = cephe(X0, Z0, 0, -1, 1, 0);
const GUNEY = cephe(-X0, -Z0, 0, 1, -1, 0);
const ARKA = cephe(X0, -Z0, -1, 0, 0, -1);

/* ---------- Cephe elemanları ---------- */
const yapraklarList = [];
function yapraklar(x, y, z, r, n, boy = .13) {
  for (let i = 0; i < n; i++) {
    const a = rast() * Math.PI * 2, u = rast() * 2 - 1, d = r * Math.cbrt(rast()), k = Math.sqrt(1 - u * u);
    yapraklarList.push([x + d * k * Math.cos(a), y + d * u * .8, z + d * k * Math.sin(a), boy * (.7 + rast() * .7), rast(), rast(), rast()]);
  }
}
function pencere(c, s, y, w, h, { panjur = 0, cerceve = 'beyaz', kasa = true } = {}) {
  c.kutu(cerceve, s, y, .02, w, h, .06);
  const n = w > 2 ? 3 : 2, p = (w - .08) / n;
  for (let i = 0; i < n; i++) {
    const sx = s - w / 2 + .04 + p * (i + .5);
    c.kutu('cam', sx, y, .055, p - .07, h - .16, .03);
    const z = rast();
    if (z < .72) c.kutu(z < .58 ? 'perde' : 'perde2', sx + (rast() - .5) * p * .3, y, .072, p * (.3 + rast() * .5), h - .2, .006);
  }
  c.kutu(cerceve, s, y + h * .22, .085, w - .08, .035, .02);
  c.kutu('sivaGri', s, y - h / 2 - .05, .09, w + .14, .07, .2);
  if (panjur) {
    const ph = h * panjur;
    c.kutu('panjur', s, y + h / 2 - ph / 2, .11, w - .06, ph, .04);
    for (let yy = .07; yy < ph; yy += .09) c.kutu('sivaGri', s, y + h / 2 - yy, .133, w - .08, .012, .008);
  }
  if (kasa) c.kutu('beyaz', s, y + h / 2 + .09, .08, w + .1, .18, .18);
}
function klima(c, s, y) {
  c.kutu('beyaz', s, y, .18, .82, .56, .32);
  const [x, z] = c.nokta(s - .12, .35);
  const g = new THREE.CircleGeometry(.2, 16); g.rotateY(c.ry); g.translate(x, y, z); ekle('metal', g);
}
function canak(c, s, y) {
  const [x, z] = c.nokta(s, .45);
  const g = new THREE.SphereGeometry(.32, 12, 6, 0, Math.PI * 2, 0, .9);
  g.rotateX(-Math.PI / 2); g.rotateY(c.ry + .5); g.translate(x, y, z); ekle('beyaz', g);
}
function korkuluk(c, s0, s1, y, o = 0) {
  const w = s1 - s0, m = (s0 + s1) / 2;
  c.kutu('beyaz', m, y + 1.0, o, w, .06, .06);
  c.kutu('beyaz', m, y + .18, o, w, .04, .04);
  const n = Math.round(w / .16);
  for (let i = 0; i <= n; i++) c.kutu('beyaz', s0 + (w * i) / n, y + .58, o, .03, .86, .03);
}
function tente(c, s, y, w) {
  const n = Math.max(2, Math.round(w / .9)), p = w / n;
  for (let i = 0; i < n; i++) {
    const g = new THREE.BoxGeometry(p - .06, .04, 1.0);
    g.rotateX(.75); g.rotateY(c.ry);
    const [x, z] = c.nokta(s - w / 2 + p * (i + .5), .4);
    g.translate(x, y, z); ekle('beyaz', g);
  }
}
/* Balkon alnı: her balkon bölmesinde döşeme hizasında hardal bant. */
function bant(c, s0, s1, y) {
  const w = s1 - s0, m = (s0 + s1) / 2;
  c.kutu('hardal', m, y + .2, .12, w - .3, .5, .24);
  for (const uc of [s0 + .15, s1 - .15]) {
    const [x, z] = c.nokta(uc, .09);
    const g = new THREE.CylinderGeometry(.15, .15, .5, 12); g.translate(x, y + .2, z); ekle('hardal', g);
  }
  c.kutu('beyaz', m, y + .47, .12, w - .2, .04, .28);
}

/* balkonda saksı ve sandalye */
function saksi(c, m, y, w) {
  for (let i = 0; i < 3; i++) {
    if (rast() > .45) continue;
    const s = m + (rast() - .5) * (w - .7);
    c.kutu('tugla', s, y + .28, -.25, .26, .3, .26);
    const [x, z] = c.nokta(s, -.25);
    yapraklar(x, y + .62, z, .28, 70);
  }
  if (rast() > .5) c.kutu('beyaz', m - w / 4, y + .55, -.7, .45, .85, .45);
}
/* Balkon bölmesinin kapalı hâli (cam balkon / panjur / beyaz doğrama). */
function kapali(c, s0, s1, y, tur) {
  const w = s1 - s0 - .2, m = (s0 + s1) / 2, h = 1.75, orta = y + .46 + h / 2;
  if (tur === 'koyu') {
    c.kutu('metal', m, orta, .02, w, h, .06);
    const n = Math.round(w / .65), p = w / n;
    for (let i = 0; i < n; i++) c.kutu('koyucam', m - w / 2 + p * (i + .5), orta, .06, p - .06, h - .1, .04);
  } else {
    pencere(c, m, orta, w, h, { panjur: tur === 'panjur' ? .92 : tur === 'yarim' ? .45 : 0 });
  }
}

/* ---------- Cephe: gövde, balkon, pencere ve kapılar kat planından ----------
   Konumlar planveri.js '6' (bugünkü bina) verisinden; balkon kapatmaları, klima,
   tente ve çanaklar fotoğraflardan. */
onek = 'eski:';
const yaprakBas = yapraklarList.length;
const PLAN = katGeometrisi(SENARYOLAR[6]);
const plan = planArac({ THREE, cephe, X0, Z0 });
function prizma(ad, sekil, y, h) {
  const g = new THREE.ExtrudeGeometry(sekil, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, y, 0); ekle(ad, g);
}

/* Balkonların bugünkü hali, alttan üste 1..6. kat (ön cephe fotoğrafı, değerleme raporu s.5). */
const ACIK = new Set(['acik', 'tente']);
const KAPATMA = {
  koseKuzey: ['koyu', 'panjur', 'acik', 'acik', 'cam', 'panjur'],
  koseGuney: ['koyu', 'tente', 'acik', 'acik', 'tente', 'acik'],
  mutfakKuzey: ['cam', 'yarim', 'panjur', 'acik', 'cam', 'panjur'],
  mutfakGuney: ['panjur', 'cam', 'acik', 'acik', 'cam', 'cam'],
  salon: ['cam', 'acik', 'acik', 'cam', 'acik', 'cam'],
  arka: ['acik', 'cam', 'acik', 'cam', 'acik', 'cam'],
};
function balkonTuru(b) {
  if (b.v0 > 17) return 'arka';
  if (b.v0 > .5) return 'salon';
  if (b.u1 - b.u0 > 3) return b.u0 < 1 ? 'koseKuzey' : 'koseGuney';
  return b.u0 < 10 ? 'mutfakKuzey' : 'mutfakGuney';
}
/* korkuluğun üstündeki cam balkon / panjur; 'koyu' döşemeden başlar */
function kapatma(c, en, y, tur) {
  const alt = tur === 'koyu' ? .08 : .95, ust = 2.13, h = ust - alt, orta = y + alt + h / 2;
  const cerceve = tur === 'panjur' ? 'kahve' : 'beyaz';
  for (const yy of [alt, ust - .03]) c.kutu(cerceve, en / 2, y + yy, -.11, en, .06, .07);
  const n = Math.max(1, Math.round(en / (tur === 'koyu' ? .62 : .85))), w = en / n;
  for (let k = 0; k <= n; k++) c.kutu(cerceve, w * k, orta, -.11, .05, h, .07);
  for (let k = 0; k < n; k++) {
    const sx = w * (k + .5);
    if (tur !== 'panjur') c.kutu(tur === 'koyu' ? 'koyucam' : 'cam', sx, orta, -.12, w - .05, h - .06, .02);
    if (tur === 'panjur' || tur === 'yarim') {
      const ph = h * (tur === 'panjur' ? .94 : .5);
      c.kutu('panjur', sx, y + ust - ph / 2, -.095, w - .06, ph, .03);
      for (let yy = .09; yy < ph; yy += .11) c.kutu('sivaGri', sx, y + ust - yy, -.075, w - .08, .014, .008);
    } else if (tur === 'cam' && rast() < .6) c.kutu('perde', sx, orta, -.15, w * .55, h - .12, .006);
  }
}
function demir(c, en, y) {
  c.kutu('beyaz', en / 2, y + .92, -.06, en, .06, .06);
  c.kutu('beyaz', en / 2, y + .1, -.06, en, .04, .04);
  /* yuvarlak köşedeki kısa parçaya tek dikme */
  const n = Math.round(en / .15);
  if (n < 2) c.kutu('beyaz', en / 2, y + .48, -.06, .028, .86, .028);
  else for (let k = 0; k <= n; k++) c.kutu('beyaz', (en * k) / n, y + .48, -.06, .028, .86, .028);
}
/* en geniş düz parça: tente ve saksılar buraya */
const anaParca = (b) => b.yollar.flatMap(plan.parcalar).reduce((a, p) => (p.en > a.en ? p : a));
const balkonOnunde = (p) => PLAN.balkonlar.some((b) => {
  const u = p.u + p.n[0] * .3, v = p.v + p.n[1] * .3;
  return u > b.u0 && u < b.u1 && v > b.v0 && v < b.v1;
});
const guneyS = (v) => D - v;                   /* GUNEY cephesinde s arkadan ölçülür */

for (const g of PLAN.govde) prizma('siva', plan.sekil(g.dis, g.delikler), ZEMIN, TEPE - ZEMIN);

/* ---------- Normal katlar ---------- */
for (let i = 0; i <= N; i++) {
  const y = ZEMIN + i * KAT;                   /* balkon döşemesi; i = N en üst balkonların tavanı */
  for (const b of PLAN.balkonlar) {
    prizma('beyaz', plan.sekil(b.dis), y - .14, .14);
    for (const yol of b.yollar) {
      plan.serit('hardal', yol, y - .25, .5, -.04, .12);
      plan.serit('beyaz', yol, y + .02, .04, -.02, .18);
    }
    if (i === N) continue;
    const tur = KAPATMA[balkonTuru(b)][i];
    for (const { c, en } of b.yollar.flatMap(plan.parcalar)) {
      if (tur !== 'koyu') demir(c, en, y);
      if (!ACIK.has(tur)) kapatma(c, en, y, tur);
    }
    const { c, en } = anaParca(b);
    if (tur === 'tente') tente(c, en / 2, y + 2.05, en - .2);
    if (ACIK.has(tur)) saksi(c, en / 2, y, en);
  }
  if (i === N) break;

  /* pencereler: denizlik döşemeden 0,9 m, üstü 2,2 m */
  PLAN.pencereler.forEach((p, k) => {
    const c = plan.yuz(p);
    let ayar = {};
    if (balkonOnunde(p)) ayar = { kasa: false, cerceve: 'kahve' };
    else if (p.n[1] < 0) {                     /* ön cephedeki iki salon penceresi */
      const kahve = p.u > 10 ? i === 2 || i === 3 : i === 1;
      ayar = { cerceve: kahve ? 'kahve' : 'beyaz', kasa: p.u < 10 || !kahve, panjur: p.u < 10 && i === 1 ? .9 : 0 };
    } else if (p.n[0]) {                       /* yan cepheler */
      const guney = p.n[0] > 0;
      ayar = { panjur: i === 0 ? .92 : (i * 3 + k) % 7 === 0 ? .6 : 0, cerceve: guney && p.v < 8 && i > 1 ? 'kahve' : 'beyaz' };
      if (guney && i < 3 && p.v > 8) tente(c, 0, y + 2.35, p.w + .15);
    }
    pencere(c, 0, y + 1.55, p.w, 1.3, ayar);
  });
  /* balkon kapıları */
  for (const p of PLAN.kapilar) {
    const c = plan.yuz(p);
    c.kutu('kahve', 0, y + 1.1, .01, p.w + .08, 2.2, .06);
    c.kutu('cam', 0, y + 1.1, .045, p.w - .08, 2.06, .03);
    if (rast() < .4) c.kutu('perde', 0, y + 1.1, .064, p.w * .5, 2, .006);
  }

  /* klima, tente ve çanaklar (fotoğraftan, yaklaşık) */
  if (i === 0) tente(ON, 9, y + 2.15, 1.7), klima(ON, 6, y + .45);
  if (i === 1) tente(ON, 5.82, y + 2.4, 2.2), canak(ON, 11.3, y + 1.35);
  if (i === 3) canak(ON, 11.3, y + 1.45);
  if (i === 4) tente(ON, 9, y + 2.2, 1.9), klima(ON, 5.35, y + .45), klima(ON, 6.35, y + .45);
  if (i === 5) tente(ON, 5.82, y + 2.45, 2.1), klima(ON, 14.85, y + .45);
  klima(ON, [13.6, 14.45, 14.1, 14.1, 14.3, 13.75][i], y + .45);
  if (i === 1 || i === 3) klima(KUZEY, 8.4, y + .45), klima(GUNEY, guneyS(10.9), y + .45);
  if (i === 2 || i === 5) klima(KUZEY, 16.9, y + .5), klima(GUNEY, guneyS(16.9), y + .5);
  if (i === 1 || i === 4) canak(GUNEY, guneyS(5), y + 1.2);
}

/* güney yanındaki uzun zemin balkonu (mimari projede) */
const zbBoy = D - 11.45;
GUNEY.kutu('beyaz', zbBoy / 2, .43, -CIKMA / 2, zbBoy, .14, CIKMA);
GUNEY.kutu('siva', zbBoy / 2, .18, -CIKMA / 2 - .1, zbBoy - .2, .36, CIKMA - .2);
korkuluk(GUNEY, .05, zbBoy - .05, .48, -.05);

/* çatı mahyaları, dallar ve elektrik telleri için ince boru */
function kablo(noktalar, kalin = .014) {
  const egri = new THREE.CatmullRomCurve3(noktalar.map((p) => new THREE.Vector3(...p)));
  ekle('metal', new THREE.TubeGeometry(egri, 24, kalin, 4));
}
/* ---------- Zemin kat ---------- */
kutu('siva', 0, ZEMIN / 2, -.75, W - 2 * CIKMA, ZEMIN, D - CIKMA);
/* Kuaför vitrini (sol) */
const GERI = cephe(-X0, Z0 - CIKMA, 1, 0, 0, 1);
GERI.kutu('beyaz', 5.2, 1.35, .03, 6.6, 2.5, .06);
for (let i = 0; i < 4; i++) GERI.kutu('cam', 2.75 + i * 1.63, 1.3, .07, 1.5, 2.3, .04);
/* Apartman girişi */
GERI.kutu('metal', 10.3, 1.3, .05, 2.0, 2.6, .08);
for (const s of [9.8, 10.8]) GERI.kutu('koyucam', s, 1.35, .1, .8, 2.3, .03);
ON.kutu('hardal', 10.265, ZEMIN - .12, .46, 3.0, .56, .1);
/* Fırın-kafe: köşeden kuzey cepheye dönen koyu sundurma */
kutu('metal', 6.9, 2.95, Z0 - .2, 7.4, .65, 2.4);
kutu('metal', X0 - .2, 2.95, Z0 - 5, 2.4, .65, 9.6);
kutu('koyucam', 6.8, 1.3, Z0 + .7, 7.0, 2.6, .08);
kutu('koyucam', X0 + .8, 1.3, Z0 - 4.6, .08, 2.6, 10);
for (let x = 3.3; x <= 10.3; x += 1.75) kutu('metal', x, 1.35, Z0 + .75, .09, 2.7, .09);
for (let z = Z0 - 9.6; z <= Z0 + .8; z += 1.7) kutu('metal', X0 + .85, 1.35, z, .09, 2.7, .09);
/* Tabelalar */
function tabela(c, s, y, o, w, h, yazi, zemin, renk) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round((512 * h) / w);
  const x = cv.getContext('2d');
  x.fillStyle = zemin; x.fillRect(0, 0, cv.width, cv.height);
  x.fillStyle = renk; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${cv.height * .6}px Georgia, serif`;
  x.fillText(yazi, cv.width / 2, cv.height / 2, cv.width * .92);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t }));
  const [px, pz] = c.nokta(s, o); m.position.set(px, y, pz); m.rotation.y = c.ry;
  return m;
}
const tabelalar = [
  tabela(ON, 10.265, ZEMIN - .12, .52, 2.7, .46, 'BUKET APT 69', '#bd8f2c', '#2b2012'),
  tabela(ON, 17.3, 2.95, 1.02, 3.6, .55, 'Burçin FIRIN CAFE', '#2b2d30', '#e8c66a'),
  tabela(GERI, 5.2, 2.36, .14, 4.6, .42, 'KUAFÖR MUTLULUK', '#f2f0ea', '#a3262c'),
];

/* ---------- Çatı ---------- */
for (const halka of PLAN.zarf) plan.serit('hardal', [...halka, halka[0]], TEPE + .17, .34, -.1, .26);
prizma('kaldirim', plan.sekil(PLAN.zarf[0]), TEPE, .06);
function kiremitCati(cx, cz, w, d, y, ic, h) {
  const a = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
  const b = a.map(([x, z]) => [x - Math.sign(x) * ic, z - Math.sign(z) * ic]);
  const v = [];
  const p = ([x, z], yy) => v.push(cx + x, yy, cz + z);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    p(a[i], y); p(a[j], y); p(b[j], y + h);
    p(a[i], y); p(b[j], y + h); p(b[i], y + h);
    /* mahya */
    kablo([[cx + a[i][0], y + .03, cz + a[i][1]], [cx + b[i][0], y + h + .03, cz + b[i][1]]], .09);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals(); ekle('kiremit', g);
}
kiremitCati(0, 0, W - .4, D - .4, TEPE + .2, 6.2, 2.1);
/* düz tesisat boşluğu: su depoları, güneş panelleri, bacalar, anten ve çanaklar */
for (const [x, z] of [[-2, -1], [0, -2.5], [2, 1.5]]) {
  const g = new THREE.CylinderGeometry(.62, .62, 1.3, 16); g.translate(x, TEPE + .75, z); ekle('beyaz', g);
}
for (const x of [-2.5, -.8, .9]) {
  const g = new THREE.BoxGeometry(1.4, .06, 2); g.rotateX(.6); g.translate(x, TEPE + 1, 2.8); ekle('koyucam', g);
}
for (const [x, z] of [[-5.5, 4], [5, -6], [-4, -7], [6.5, 3]]) { kutu('siva', x, TEPE + 2, z, .7, 2.2, .7); kutu('kiremit', x, TEPE + 3.2, z, .9, .2, .9); }
for (const [x, z] of [[3, -3], [-3, 5]]) { kutu('metal', x, TEPE + 1.8, z, .05, 3.4, .05); kutu('metal', x, TEPE + 3.3, z, .9, .04, .04); }

onek = '';
const yaprakSon = yapraklarList.length;

/* ---------- Komşu yapılar (yaklaşık) ---------- */
const komsuKutulari = [];   /* kamera bu binaların içine giremesin */
function komsu(x, z, w, d, kat, renk, { cati = true, bantRenk = 'kahve', korYuz = -1 } = {}) {
  komsuKutulari.push([x, z, w / 2 + 3, d / 2 + 3, ZEMIN + kat * KAT + 4, onek ? onek.slice(0, -1) : 'ortak']);
  const h = ZEMIN + (kat - 1) * KAT;
  kutu(renk, x, h / 2, z, w, h, d);
  const yuzler = [
    [cephe(x - w / 2, z + d / 2, 1, 0, 0, 1), w], [cephe(x + w / 2, z - d / 2, -1, 0, 0, -1), w],
    [cephe(x + w / 2, z + d / 2, 0, -1, 1, 0), d], [cephe(x - w / 2, z - d / 2, 0, 1, -1, 0), d],
  ];
  for (const [c, en] of yuzler.filter((_, i) => i !== korYuz)) {
    const n = Math.floor(en / 3.4), ara = en / n;
    for (let i = 0; i < kat; i++) for (let k = 0; k < n; k++) {
      const s = ara * (k + .5), yk = i ? ZEMIN + (i - 1) * KAT : 0;
      if (!i) { c.kutu('metal', s, 1.4, .02, ara * .7, 2.4, .05); c.kutu('koyucam', s, 1.4, .06, ara * .62, 2.2, .03); continue; }
      if (k % 3 === 1) {
        c.kutu(renk, s, yk + .1, .6, ara - .3, .18, 1.2);
        c.kutu(bantRenk, s, yk + .12, 1.22, ara - .3, .3, .06);
        korkuluk(c, s - ara / 2 + .2, s + ara / 2 - .2, yk + .2, 1.2);
        pencere(c, s, yk + 1.3, 1.9, 2.2, { kasa: false });
      } else pencere(c, s, yk + 1.55, 1.5, 1.35, { panjur: rast() < .25 ? .3 + rast() * .6 : 0 });
    }
  }
  if (cati) kiremitCati(x, z, w + .3, d + .3, h, Math.min(w, d) * .3, 1.7);
  else {
    kutu('komsu2', x, h + .5, z, w, 1, d); kutu('kaldirim', x, h + 1.05, z, w - .6, .1, d - .6);
    kutu('komsu2', x - 3, h + 2, z - 2, 5, 2, 4);
  }
}
komsu(0, -Z0 - 19, W - .4, 35.6, 7, 'komsu', { korYuz: 0 });         /* arkadaki uzun blok (batı); bize bakan yüzü düz */
onek = 'eskiB:';
komsu(-33.4, 0, 17.6, 22.4, 5, 'komsu3');                           /* aynı parseldeki diğer blok */
onek = '';
komsu(-33.4 - 17.6 / 2 - 8 - 9, 0, 18, 22.4, 5, 'komsu2', { bantRenk: 'kirmizi' });   /* diğer bloğun güneyindeki bina (bahçe aralığı ile) */
komsu(-X0 - 19, -36, 18, 30, 7, 'komsu', { bantRenk: 'sivaGri' });
onek = 'karsi:';
komsu(1, Z0 + 27, 22, 17, 7, 'komsu2', { cati: false, bantRenk: 'metal' });  /* karşıdaki yeni bina */
onek = '';
komsu(X0 + 55, -44, 16, 26, 7, 'komsu', { bantRenk: 'kirmizi' });
komsu(X0 + 90, 40, 18, 22, 7, 'komsu3');
komsu(X0 + 58, -2, 16, 30, 6, 'komsu2', { bantRenk: 'sivaGri' });
komsu(-X0 - 30, Z0 + 46, 30, 16, 6, 'komsu');

/* ---------- Yeni bina seçenekleri (yeni.js) ---------- */
/* her seçenek kendi kat planından; “Aynı kat” yeni binanın Z+6 planıdır */
const PLAN_ADI = { 6: '6y' };
const YENI_SEC = [['6', 6, 0], ['6g', 6, 3.9], ['7', 7, 0], ['8', 8, 0], ['8t', 8, 0, { telafi: true }]];
const yeniTabela = {}, yeniYaprak = {};
for (const [k, n, uz, ekSec] of YENI_SEC) {
  onek = `y${k}:`;
  const bas = yapraklarList.length;
  yeniTabela[k] = yeniBinaKur({ THREE, RoundedBoxGeometry, mat, M, puruz, kutu, cephe, ekle, prizma, tabela, yapraklar, rast, kiremitCati, X0, Z0, D, CIKMA }, n, uz, { ...ekSec, plan: SENARYOLAR[PLAN_ADI[k] ?? k] });
  yeniYaprak[k] = yapraklarList.splice(bas);
}
onek = '';

/* ---------- Sokak ---------- */
kutu('zemin', 0, -.3, 0, 260, .4, 260);
kutu('asfalt', 0, -.08, Z0 + 10, 200, .06, 7.5);                    /* Muharrem Candaş Sk. (parke) */
kutu('asfalt', X0 + 9, -.07, 0, 7.5, .06, 200);                     /* 1997. Sk. */
kutu('kaldirim', (-X0 - 9 + X0 + 5.2) / 2, 0, Z0 + 4.1, W + 14.2, .12, 4.2);
kutu('kaldirim', X0 + 3.1, .005, -Z0 / 2 - 8, 4.2, .12, D + 34);
kutu('kaldirim', 2, 0, Z0 + 16, 44, .12, 4.4);
kutu('kaldirim', X0 + 24, 0, 0, 20, .12, 80);                       /* istasyon meydanı */
onek = 'eskiBahce:';
kutu('toprak', -X0 - 5, -.06, -8, 10, .06, 34);                     /* güney otoparkı */
onek = '';
/* bordürler */
kutu('sivaGri', -4, .06, Z0 + 6.25, W + 14, .16, .18); kutu('sivaGri', X0 + 5.25, .06, -18, .18, .16, D + 36);
/* otopark bariyeri (Z+6 geniş senaryosunda gizlenir) */
onek = 'dar:';
for (let i = 0; i < 10; i++) kutu(i % 2 ? 'beyaz' : 'kirmizi', -X0 - 9 + i * .85, 1.05, Z0 + 1.5, .85, .12, .08);
kutu('hardal', -X0 - .8, .6, Z0 + 1.5, .2, 1.2, .2);
onek = '';
/* tuğla babalı, ferforjeli bahçe duvarı ve yeşil çit */
function duvar(c, s0, s1, o) {
  c.kutu('tugla', (s0 + s1) / 2, .22, o, s1 - s0, .44, .22);
  for (let s = s0; s <= s1 + .01; s += 3.2) c.kutu('tugla', s, .55, o, .45, 1.1, .45);
  for (let s = s0 + .3; s < s1; s += .16) c.kutu('metal', s, .72, o, .025, .62, .025);
  c.kutu('metal', (s0 + s1) / 2, 1.04, o, s1 - s0, .04, .04);
}
onek = 'eski:';
duvar(ON, 0, 8.6, 2.0); duvar(ON, 11.6, 13, 2.0); duvar(KUZEY, 10.4, D, 2.2); duvar(GUNEY, .5, D, 1.3);
for (let s = 10.8; s < D - .5; s += .55) { const [x, z] = KUZEY.nokta(s, 1.6); yapraklar(x, .75, z, .6, 160, .1); }
for (let s = .4; s < 3.6; s += .6) { const [x, z] = ON.nokta(s, 1.4); yapraklar(x, .8, z, .55, 160, .1); }
/* kafe şemsiyesi ve tente */
KUZEY.kutu('beyaz', 14.5, 2.75, .9, 6.5, .08, 2.2);
onek = '';
function agac(x, z, b = 1) {
  const g = new THREE.CylinderGeometry(.11 * b, .19 * b, 3 * b, 9); g.translate(x, 1.5 * b, z); ekle('govde', g);
  for (const [dx, dy, dz, r] of [[0, 3.9, 0, 1.5], [.9, 3.2, .5, 1], [-.9, 3.4, -.4, 1.1], [.2, 4.8, -.3, .9]]) {
    kablo([[x, 2.4 * b, z], [x + dx * b * .6, (dy - .3) * b, z + dz * b * .6]], .05 * b);
    yapraklar(x + dx * b, dy * b, z + dz * b, r * b, Math.round(380 * r), .17 * b);
  }
}
agac(X0 + 2.6, -Z0 + 3, 1.15);
onek = 'dar:';
const darBas = yapraklarList.length;
agac(-X0 - 1.6, Z0 + 1.2, .85);
const darYaprak = yapraklarList.splice(darBas);
onek = '';
agac(X0 + 3.6, Z0 + 4.6, .7); agac(X0 + 3, -Z0 - 9, 1);
/* İki blok ortak dönüşüm: yenilenen B Blok (bugünkü kat sayısı Z+4) + ortak bahçe ve bodrum rampası */
{
  onek = 'yab:';
  const abBas = yapraklarList.length;
  yeniTabela.ab = yeniBinaKur({ THREE, RoundedBoxGeometry, mat, M, puruz, kutu, cephe, ekle, prizma, tabela, yapraklar, rast, kiremitCati, X0, Z0, D, CIKMA }, 4, 0, { bazX0: 8.8, merkezX: -33.4, ad: 'B BLOK 67', bBlok: true });
  /* ortak bahçe ve peyzaj adası (A: -14,2 .. B: -24,6) */
  kutu('kaldirim', -19.4, -.04, 0, 10.4, .08, 26);
  kutu('ytas', -19.4, .22, 6.2, 4.6, .44, 5.2);
  kutu('toprak', -19.4, .45, 6.2, 4.2, .05, 4.8);
  yapraklar(-19.4, .95, 6.2, 1.4, 260, .14);
  agac(-19.4, 6.2, .65);
  /* yaya yürüyüş taşları */
  for (const z of [2.4, .8, -.8]) kutu('ysove', -19.4, .02, z, 5.6, .04, .75);
  /* ortak 1 bodrum otopark rampası girişi (batı/arka bölüm) */
  kutu('asfalt', -19.4, -.02, -6.5, 4.0, .06, 12);
  kutu('ytas', -21.5, .55, -6.5, .28, 1.1, 12.2);
  kutu('ytas', -17.3, .55, -6.5, .28, 1.1, 12.2);
  kutu('dukkan', -19.4, 1.0, -12.2, 4.0, 2.0, .4);
  kutu('yant', -19.4, 2.05, -12.2, 4.5, .22, .8);
  yeniYaprak.ab = yapraklarList.splice(abBas);
  onek = '';
  komsuKutulari.push([-33.4, 0, 17.6 / 2 + 3, 22.4 / 2 + 3, 3.25 + 4 * 2.85 + 4, 'yab']);
}
for (let i = 0; i < 16; i++) agac(-X0 - 9 - (i % 4) * 4.5, Z0 + 18 + Math.floor(i / 4) * 5, 1 + (i % 3) * .15);
for (let i = 0; i < 6; i++) agac(X0 + 18, -24 + i * 9, .9);
/* elektrik direkleri ve teller */
for (const [x, z] of [[-X0 - 2, Z0 + 5.6], [X0 + 4.6, Z0 + 5.6], [X0 + 4.6, -Z0 - 12]]) {
  const g = new THREE.CylinderGeometry(.11, .17, 9, 8); g.translate(x, 4.5, z); ekle('sivaGri', g);
  kutu('metal', x, 8.7, z, 1.1, .07, .07);
}
for (const dx of [-.45, 0, .45]) {
  kablo([[X0 + 4.6 + dx, 8.75, Z0 + 5.6], [X0 + 4.6 + dx, 8.1, -1], [X0 + 4.6 + dx, 8.75, -Z0 - 12]], .012);
  kablo([[-X0 - 2 + dx, 8.75, Z0 + 5.6], [-24, 8.2, Z0 + 5.8], [-44, 8.75, Z0 + 5.8]], .012);
}
/* park etmiş araçlar */
function arac(x, z, ry, renk) {
  const parca = (ad, noktalar, en) => {
    const s = new THREE.Shape(noktalar.map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(s, { depth: en, bevelEnabled: true, bevelSize: .09, bevelThickness: .09, bevelSegments: 3 });
    g.translate(0, 0, -en / 2); g.rotateY(ry); g.translate(x, 0, z); ekle(ad, g);
  };
  parca(renk, [[-2.05, .4], [2.05, .4], [2.08, .82], [1.25, 1.0], [-1.55, 1.04], [-2.08, .9]], 1.62);
  parca('koyucam', [[-1.45, 1.05], [1.15, 1.02], [.55, 1.46], [-1.0, 1.5]], 1.5);
  parca(renk, [[-1.0, 1.5], [.55, 1.46], [.4, 1.55], [-.9, 1.57]], 1.48);
  for (const tx of [-1.35, 1.35]) for (const tz of [-.82, .82]) {
    for (const [ad, r, k] of [['metal', .34, .22], ['gri', .18, .24]]) {
      const g = new THREE.CylinderGeometry(r, r, k, 16); g.rotateX(Math.PI / 2); g.translate(tx, .34, tz); g.rotateY(ry); g.translate(x, 0, z); ekle(ad, g);
    }
  }
}
arac(-6, Z0 + 7.4, 0, 'beyaz'); arac(16, Z0 + 7.4, 0, 'gri'); arac(-24, Z0 + 7.4, 0, 'mavi');
onek = 'dar:';
arac(-X0 - 3.6, -1, Math.PI, 'mavi'); arac(-X0 - 3.8, -7, Math.PI, 'gri');
onek = '';
onek = 'eskiBahce:';
arac(-X0 - 6.5, -13, Math.PI / 2, 'beyaz');
onek = '';
for (let i = 0; i < 6; i++) arac(X0 + 17, -3 - i * 2.4, 0, ['beyaz', 'gri', 'kirmizi', 'beyaz', 'mavi', 'gri'][i]);

/* ---------- Sahne ---------- */
const mobil = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
const tuval = document.getElementById('sahne');
const cizici = new THREE.WebGLRenderer({ canvas: tuval, antialias: true });
cizici.setPixelRatio(Math.min(devicePixelRatio, mobil ? 1.5 : 2));
cizici.shadowMap.enabled = true;
cizici.shadowMap.type = THREE.PCFShadowMap;
const sahne = new THREE.Scene();
cizici.toneMapping = THREE.ACESFilmicToneMapping;
cizici.toneMappingExposure = .88;
/* gökyüzü: degrade ve bulut; camlardaki yansıma da buradan */
const gok = (() => {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024;
  const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0, '#4a7fc4'); g.addColorStop(.36, '#86b2e4'); g.addColorStop(.5, '#dbe8f4'); g.addColorStop(.53, '#b7ae9e'); g.addColorStop(1, '#6e675c');
  x.fillStyle = g; x.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 70; i++) {
    const cx = rast() * 2048, cy = 120 + rast() * 340, gen = 40 + rast() * 110;
    for (let k = 0; k < 16; k++) {
      const px = cx + (rast() - .5) * gen * 2.4, py = cy + (rast() - .5) * gen * .5, r = gen * (.2 + rast() * .4);
      const b = x.createRadialGradient(px, py, 0, px, py, r);
      b.addColorStop(0, 'rgba(255,255,255,.3)'); b.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = b; x.fillRect(px - r, py - r, 2 * r, 2 * r);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
sahne.background = gok;
sahne.environment = gok;
sahne.environmentIntensity = .5;
sahne.fog = new THREE.Fog(0xdbe8f4, 160, 380);
sahne.add(new THREE.HemisphereLight(0xdfeeff, 0x9a8a70, .7));
const gunes = new THREE.DirectionalLight(0xffe2b4, 2.9);
gunes.position.set(48, 55, 38);
gunes.shadow.radius = 4;
gunes.castShadow = true;
const golgeBoy = mobil ? 1024 : (innerWidth < 1100 ? 2048 : 4096);
gunes.shadow.mapSize.set(golgeBoy, golgeBoy);
Object.assign(gunes.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 180 });
gunes.shadow.bias = -.0005; gunes.shadow.normalBias = .03;
sahne.add(gunes);

/* dünya ölçeğinde UV: doku her parçada aynı büyüklükte görünür */
function uvVer(g, olcek) {
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    let u, v;
    if (ny > .5) [u, v] = nx > nz ? [p.getZ(i), p.getX(i)] : [p.getX(i), p.getZ(i)];
    else [u, v] = [nx > nz ? p.getZ(i) : p.getX(i), p.getY(i)];
    uv[2 * i] = u / olcek; uv[2 * i + 1] = v / olcek;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
const karsi = [], gruplar = {};
for (const [ad, parcalar] of yigin) {
  const m = M[ad.split(':').pop()];
  for (const g of parcalar) uvVer(g, m.userData.olcek);
  const mesh = new THREE.Mesh(mergeGeometries(parcalar, false), m);
  mesh.castShadow = ad !== 'zemin' && !m.transparent; mesh.receiveShadow = true;
  if (ad.startsWith('karsi:')) karsi.push(mesh);
  const g = ad.includes(':') ? ad.split(':')[0] : 'ortak';
  (gruplar[g] ??= []).push(mesh);
  sahne.add(mesh);
}
/* yapraklar: eski binanın saksıları ayrı tutulur */
function yaprakKumesi(liste, grup) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, -.45, 0, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, .45, 0], 3));
  g.computeVertexNormals();
  const yaprak = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .75 }), liste.length);
  const o = new THREE.Object3D(), renk = new THREE.Color();
  liste.forEach(([x, y, z, b, a, c, d], i) => {
    o.position.set(x, y, z); o.rotation.set((a - .5) * 2.2, c * 6.28, (d - .5) * 1.6); o.scale.setScalar(b);
    o.updateMatrix(); yaprak.setMatrixAt(i, o.matrix);
    yaprak.setColorAt(i, renk.setHSL(.24 + a * .07, .42, .2 + d * .17));
  });
  yaprak.castShadow = !mobil; yaprak.receiveShadow = true;
  (gruplar[grup] ??= []).push(yaprak);
  sahne.add(yaprak);
}
yaprakKumesi(yapraklarList.slice(yaprakBas, yaprakSon), 'eski');
yaprakKumesi([...yapraklarList.slice(0, yaprakBas), ...yapraklarList.slice(yaprakSon)], 'ortak');
yaprakKumesi(darYaprak, 'dar');
(gruplar.eski ??= []).push(...tabelalar);
sahne.add(...tabelalar);
for (const [k] of [...YENI_SEC, ['ab']]) {
  yaprakKumesi(yeniYaprak[k], `y${k}`);
  (gruplar[`y${k}`] ??= []).push(...yeniTabela[k]);
  sahne.add(...yeniTabela[k]);
}
if (FOTO) {
  const foto = new Image();
  foto.onload = () => {
    const cv = document.createElement('canvas');
    cv.width = foto.width; cv.height = foto.height;
    const x = cv.getContext('2d', { willReadFrequently: true });
    x.drawImage(foto, 0, 0);
    /* köşe balkonların yanlarında fotoğrafta kalan gökyüzü saydam yapılır */
    const im = x.getImageData(0, 0, cv.width, cv.height), d = im.data, kenar = cv.width * .1;
    for (let py = 0; py < cv.height; py++) for (let px = 0; px < cv.width; px++) {
      const i = 4 * (py * cv.width + px);
      if ((px < kenar || px > cv.width - kenar) && d[i + 2] - d[i] > 30 && d[i + 2] > 120) d[i + 3] = 0;
    }
    x.putImageData(im, 0, 0);
    /* doku, tuval gerçek boyutunu aldıktan sonra kurulur */
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const h = TEPE + .34 - ZEMIN;
    const yuz = new THREE.Mesh(new THREE.PlaneGeometry(W, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: 0xe4e0d8, alphaTest: .5 }));
    yuz.position.set(0, ZEMIN + h / 2, Z0 + .03);
    yuz.visible = durum.bina === 'eski' && durum.otopark === 'yok';
    (gruplar.eski ??= []).push(yuz);
    sahne.add(yuz);
    uyandir();
  };
  foto.src = 'on-cephe.jpg';
}

/* ---------- Otopark kesiti (şematik) ---------- */
function otoparkKur(genis) {
  const g = new THREE.Group();
  const duz = (renk, ek = {}) => new THREE.MeshStandardMaterial({ color: renk, roughness: .8, ...ek });
  const koy = (w, h, d, x, y, z, m, golge = true) => {
    const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    k.position.set(x, y, z); k.castShadow = golge; k.receiveShadow = true; g.add(k); return k;
  };
  const x1 = X0, x0 = genis ? -42 : -X0, z0 = -Z0, z1 = Z0, w = x1 - x0, xm = (x0 + x1) / 2;
  const zemin = duz(0x8f9092), duvar = duz(0xc9c4ba), cizgi = duz(0xffffff), kolon = duz(0xb9b2a5);
  koy(w, .3, z1 - z0, xm, -3.35, 0, zemin);
  for (const z of [z0, z1]) koy(w, 1.3, .3, xm, -2.55, z, duvar);
  for (const x of [x0, x1]) koy(.3, 1.3, z1 - z0, x, -2.55, 0, duvar);
  const renkler = [0xf1efe8, 0x9a9ea3, 0x2d4f8e, 0xc23b30, 0x34373c];
  /* iki sıra park yeri, ortada 6 m yol */
  let sayi = 0;
  const hedef = genis ? 36 : 11;
  const yerler = [];
  if (genis) for (const z of [-7.9, 7.9]) for (let x = x0 + 1.6; x < x1 - 4.6; x += 2.55) yerler.push([x, z, Math.PI / 2]);
  else for (const x of [-7.6, 3.3]) for (let z = z0 + 1.6; z < z1 - 1.2; z += 2.55) yerler.push([x, z, 0]);
  for (const [x, z, ry] of yerler) {
    if (sayi >= hedef) break;
    const a = new THREE.Group(); a.position.set(x, -3.2, z); a.rotation.y = ry;
    const renk = duz(renkler[sayi % renkler.length], { roughness: .35, metalness: .4 });
    const govde = new THREE.Mesh(new RoundedBoxGeometry(4.3, .7, 1.8, 3, .25), renk); govde.position.y = .55;
    const kabin = new THREE.Mesh(new RoundedBoxGeometry(2.2, .65, 1.65, 3, .25), duz(0x3a4754, { metalness: .6, roughness: .15 })); kabin.position.set(-.2, 1.15, 0);
    govde.castShadow = kabin.castShadow = true; a.add(govde, kabin);
    for (const dz of [-1.2, 1.2]) { const c = new THREE.Mesh(new THREE.BoxGeometry(4.9, .02, .07), cizgi); c.position.set(0, .02, dz); a.add(c); }
    g.add(a); sayi++;
  }
  /* rampa (cadde tarafından iner) ve kolonlar */
  const rampa = koy(3.2, .2, 17, x1 - 2.1, -1.6, z1 - 6.8, duz(0x6d6f73)); rampa.rotation.x = -Math.atan(3.2 / 17);
  for (let x = x0 + .4; x < x1; x += 6.4) for (const z of [-3.4, 3.4]) koy(.45, 1.6, .45, x, -2.4, z, kolon);
  /* üstteki binaların saydam hacmi */
  const cam = duz(0xe6c592, { transparent: true, opacity: .13, depthWrite: false });
  const hacim = (bw, bh, bd, x) => {
    const k = koy(bw, bh, bd, x, bh / 2, 0, cam, false);
    const c = new THREE.LineSegments(new THREE.EdgesGeometry(k.geometry), new THREE.LineBasicMaterial({ color: 0x8a6420 }));
    c.position.copy(k.position); g.add(c);
  };
  const buketGrup = new THREE.Group();
  const bk = new THREE.Mesh(new THREE.BoxGeometry(W, 1, D), cam);
  bk.position.set(0, .5, 0);
  const bc = new THREE.LineSegments(new THREE.EdgesGeometry(bk.geometry), new THREE.LineBasicMaterial({ color: 0x8a6420 }));
  bc.position.copy(bk.position);
  buketGrup.add(bk, bc); buketGrup.scale.y = TEPE; g.add(buketGrup);
  g.userData.buketHacim = buketGrup;
  const bBlokGrup = new THREE.Group();
  const bbk = new THREE.Mesh(new THREE.BoxGeometry(17.6, 1, D), cam);
  bbk.position.set(-33.4, .5, 0);
  const bbc = new THREE.LineSegments(new THREE.EdgesGeometry(bbk.geometry), new THREE.LineBasicMaterial({ color: 0x8a6420 }));
  bbc.position.copy(bbk.position);
  bBlokGrup.add(bbk, bbc); bBlokGrup.scale.y = ZEMIN + 4 * KAT; g.add(bBlokGrup);
  g.userData.bBlokHacim = bBlokGrup;
  /* parsel sınırı ve çevresindeki yol */
  const sinir = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(61, .01, 27)), new THREE.LineBasicMaterial({ color: 0x55555a }));
  sinir.position.set(-16.2, 0, 1.5); g.add(sinir);
  koy(72, .1, 6, -16, -3.6, Z0 + 9, duz(0xb5afa4));
  koy(6, .1, 36, X0 + 8, -3.6, 0, duz(0xb5afa4));
  g.visible = false; sahne.add(g);
  return g;
}
const otoparklar = { bina: otoparkKur(false), parsel: otoparkKur(true) };

/* ---------- Bugünkü yükseklik: yeni binayı saran kırmızı kesik çizgi ---------- */
const hizaBoya = new THREE.MeshBasicMaterial({ color: 0xe0200f });
function hizaKur(xMin, xMax) {
  const g = new THREE.Group();
  const z = Z0 + .18;
  for (const [ax, az, bx, bz] of [[xMin, z, xMax, z], [xMax, z, xMax, -z], [xMax, -z, xMin, -z], [xMin, -z, xMin, z]]) {
    const boy = Math.hypot(bx - ax, bz - az), n = Math.round(boy / 1.3);
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n;
      const p = new THREE.Mesh(new THREE.BoxGeometry(ax === bx ? .14 : .85, .16, ax === bx ? .85 : .14), hizaBoya);
      p.position.set(ax + (bx - ax) * t, BUGUN, az + (bz - az) * t);
      g.add(p);
    }
  }
  sahne.add(g);
  return g;
}
const hiza = hizaKur(-X0 - .18, X0 + .18);
const hizaGenis = hizaKur(-X0 - 3.9 - .18, X0 + .18);
/* etiket, kameraya en yakın köşeye tutunur */
const hizaEtiket = document.getElementById('hiza');
const koseYap = (xMin, xMax) => [[xMax, 1], [xMin, 1], [xMax, -1], [xMin, -1]].map(([vx, b]) => new THREE.Vector3(vx, BUGUN, b * (Z0 + .18)));
const koseler = koseYap(-X0 - .18, X0 + .18);
const koselerGenis = koseYap(-X0 - 3.9 - .18, X0 + .18);
const izdusum = new THREE.Vector3();
function hizaYaz() {
  const aktif = hiza.visible || hizaGenis.visible;
  hizaEtiket.hidden = !aktif;
  if (!aktif) return;
  const liste = hizaGenis.visible ? koselerGenis : koseler;
  const yakin = liste.reduce((a, b) => (kamera.position.distanceToSquared(b) < kamera.position.distanceToSquared(a) ? b : a));
  izdusum.copy(yakin).project(kamera);
  if (izdusum.z > 1) { hizaEtiket.hidden = true; return; }
  const en = hizaEtiket.offsetWidth, w = tuval.clientWidth, h = tuval.clientHeight;
  const px = Math.min(w - en - 8, Math.max(8, (izdusum.x + 1) / 2 * w - en / 2));
  const py = (1 - izdusum.y) / 2 * h - hizaEtiket.offsetHeight - 6;
  hizaEtiket.style.transform = `translate(${Math.round(px)}px, ${Math.round(py)}px)`;
}

const kamera = new THREE.PerspectiveCamera(40, 1, .5, 600);
const kontrol = new OrbitControls(kamera, tuval);
kontrol.enableDamping = true;
kontrol.maxPolarAngle = Math.PI / 2 - .02;
kontrol.minDistance = 8;
kontrol.maxDistance = 170;
kontrol.autoRotateSpeed = 1.2;

/* yon: hedeften kameraya; en/boy: sığması gereken alan (m) */
const ACILAR = {
  cadde: { hedef: [1, 11, 2], yon: [.6, -.06, .8], en: 36, enDar: 31, boy: 33 },
  on: { hedef: [0, 9.5, Z0], yon: [0, .05, 1], en: 23, enDar: 22.5, boy: 31 },
  kus: { hedef: [0, 10, -3], yon: [.5, .8, .65], en: 52, enDar: 40, boy: 52 },
  tur: { hedef: [0, 10, 0], yon: [.65, .4, .65], en: 38, enDar: 33, boy: 34 },
};
let secili = 'cadde';
const OTOPARK_ACI = {
  bina: { hedef: [0, 0, 0], yon: [.45, .82, .6], en: 36, enDar: 30, boy: 36 },
  parsel: { hedef: [-16, 0, 0], yon: [.12, .85, .72], en: 66, enDar: 58, boy: 44 },
};
function aciyaGit(ad) {
  secili = ad;
  const ikiBlok = durum.bina === 'yeni' && durum.kat === 'ab' && durum.otopark === 'yok';
  const a0 = durum.otopark === 'yok' ? ACILAR[ad] : OTOPARK_ACI[durum.otopark];
  const a = ikiBlok ? { ...a0, hedef: [-11, a0.hedef[1], a0.hedef[2]], en: a0.en + 20, enDar: a0.enDar + 18 } : a0;
  const dar = kamera.aspect < .8;
  kamera.fov = dar ? 55 : 40;
  const tw = tuval.clientWidth, th = tuval.clientHeight;
  /* bina, üstteki ve alttaki düğmelerin arasında kalan boşluğa sığdırılır */
  const ust = document.getElementById('binalar').getBoundingClientRect().bottom;
  const alt = document.getElementById('panel').offsetHeight + 16;
  /* yeni binada en yüksek seçenek de başlığın altında kalmalı; kat değişince açı bozulmaz */
  const ek = durum.bina === 'yeni' && durum.otopark === 'yok' && ad !== 'kus' ? 1 : 0;
  const oran = Math.min(1.7, th / Math.max(200, th - (ust + alt) * .75));
  kamera.setViewOffset(tw, th, 0, Math.round((alt - ust) / 2), tw, th);
  kamera.updateProjectionMatrix();
  const t = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
  const uzak = Math.min(kontrol.maxDistance, Math.max(oran * (a.boy + 7 * ek) / (2 * t), (dar ? a.enDar : a.en) / (2 * t * kamera.aspect)));
  kontrol.target.set(a.hedef[0], a.hedef[1] + 2.5 * ek, a.hedef[2]);
  kamera.position.set(...a.yon).normalize().multiplyScalar(uzak).add(kontrol.target);
  /* cadde seviyesinde göz yüksekliğinin altına inme */
  kamera.position.y = Math.max(kamera.position.y, 1.7);
  kontrol.maxPolarAngle = Math.PI / 2 - .02;
  kontrol.autoRotate = ad === 'tur' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  kontrol.update();
  for (const d of document.querySelectorAll('nav button')) d.setAttribute('aria-pressed', String(d.dataset.aci === ad));
  uyandir();
}

let isle = null;
if (!mobil) {
  try {
    const hedefTampon = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
    isle = new EffectComposer(cizici, hedefTampon);
    isle.addPass(new RenderPass(sahne, kamera));
    const ao = new GTAOPass(sahne, kamera, 1, 1);
    ao.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 2, scale: 1.3, samples: 16 });
    ao.blendIntensity = .9;
    isle.addPass(ao);
    isle.addPass(new OutputPass());
  } catch (err) {
    console.warn('Post-processing devre dışı:', err);
    isle = null;
  }
}

let sonHareket = performance.now();
function uyandir() { sonHareket = performance.now(); }

function boyutla() {
  const w = tuval.clientWidth, h = tuval.clientHeight;
  cizici.setPixelRatio(Math.min(devicePixelRatio, mobil ? 1.5 : 2));
  cizici.setSize(w, h, false);
  if (isle) {
    isle.setPixelRatio(Math.min(devicePixelRatio, 2));
    isle.setSize(w, h);
  }
  kamera.aspect = w / h;
  kamera.updateProjectionMatrix();
  aciyaGit(secili);
  uyandir();
}
const durum = { bina: 'eski', kat: '6', otopark: 'yok' };
const katSayi = () => (durum.kat === '6g' || durum.kat === 'ab' ? 6 : durum.kat === '8t' ? 8 : Number(durum.kat));
/* kaba hesap: kapalı çıkma kalkınca kat alanı küçülür */
const OZET = {
  6: 'Zemin + 6 · 20,35 m (bugünkünden 1,45 m yüksek) · 24 daire · kapalı çıkma olur · 2. asansör zorunlu, daireler yaklaşık %5 küçülür (kat planında “Z+6 yeni bina”) · tapuda 29 bölüm var, burada 28 (24 daire + 4 dükkân)',
  '6g': 'Zemin + 6 geniş · 20,35 m · güneye +3,9 m (%20 ek alan tabanda, kapalı çıkma korunur) · 5 daire/kat = 30 daire (24 daire + 6 satılık 1+1) · alan hakkı yetmeyebilir · K B.2.1 ve B Blok onayı gerekir',
  ab: 'İki blok varsayımsal ortak dönüşüm (A+B · 2490/29) · A Blok: Z+6 geniş (20,35 m, 30 daire) · B Blok 759 listesinde YOKTUR; bugünkü kat sayısı Z+4 ile gösterilir, ek kat varsayılmadı · altta tek ortak 1 bodrum (~33–40 araç)',
  7: 'Zemin + 7 · 23,20 m (bugünkünden 4,3 m yüksek) · 28 daire · %20 ile · kapalı çıkma yasak · 2. merdiven + III.C maliyeti · konsept planda net ~67–71 m²/daire (1 m telafiyle ~75–78)',
  8: 'Zemin + 8 · 26,05 m (bugünkünden 7,15 m yüksek) · 32 daire · %20 ile · kapalı çıkma yasak · 2. merdiven + III.C maliyeti · konsept planda net ~67–71 m²/daire',
  '8t': 'Zemin + 8 · 1 m telafili (PAİY 5/30-b) · 26,05 m · Doğu & Kuzey cephelerinde temele inen kolonlarla +1 m (zeminde açık revak, B Blok onayı gerektirmez) · 32 daire: 4’lü (~75–78 m²) veya karma (24 × 3+1 ~84–87 m² + 8 satılık 1+1) · 2. merdiven + III.C maliyeti',
};
const OTOPARK_OZET = {
  bina: 'Yalnız bina altı, 1 bodrum: yaklaşık 9–14 araç. İhtiyaç 18–30 araç.',
  parsel: 'Parsel geneli, 1 bodrum: yaklaşık 33–40 araç. B Blok 759 listesinde olmadığından gönüllü anlaşma (KMK md. 19) veya B Blok 6306 tespiti gerekir.',
};
function goster() {
  const oto = durum.otopark !== 'yok';
  const ikiBlok = durum.bina === 'yeni' && durum.kat === 'ab';
  const genis = durum.bina === 'yeni' && (durum.kat === '6g' || ikiBlok);
  const telafi = durum.bina === 'yeni' && durum.kat === '8t';
  const acik = oto ? [] : [
    'ortak', 'karsi',
    ...(ikiBlok ? [] : ['eskiB', 'eskiBahce']),
    ...(genis ? [] : ['dar']),
    ...(durum.bina === 'eski' ? ['eski'] : ikiBlok ? ['y6g', 'yab'] : [`y${durum.kat}`]),
  ];
  for (const [ad, liste] of Object.entries(gruplar)) for (const m of liste) m.visible = acik.includes(ad);
  const ks = katSayi();
  for (const [ad, g] of Object.entries(otoparklar)) {
    g.visible = durum.otopark === ad;
    if (g.userData.buketHacim) {
      g.userData.buketHacim.scale.y = durum.bina === 'yeni' ? 3.25 + ks * 2.85 : BUGUN;
      g.userData.buketHacim.scale.x = genis ? (W + 3.9) / W : 1;
      g.userData.buketHacim.position.x = genis ? -1.95 : 0;
    }
    if (g.userData.bBlokHacim) {
      g.userData.bBlokHacim.scale.y = ikiBlok ? 3.25 + 4 * 2.85 : ZEMIN + 4 * KAT;
    }
  }
  const ozet = oto ? OTOPARK_OZET[durum.otopark] : durum.bina === 'yeni' ? OZET[durum.kat] : '';
  const p = document.getElementById('ozet'); p.textContent = ozet; p.hidden = !ozet;
  document.getElementById('katlar').hidden = durum.bina !== 'yeni' || oto;
  document.getElementById('otoparklar').hidden = durum.bina !== 'yeni';
  document.querySelector('nav').hidden = oto;
  hiza.visible = durum.bina === 'yeni' && !oto && !genis;
  hizaGenis.visible = genis && !oto;
  document.getElementById('altBaslik').textContent = `Bostanlı · ${durum.bina === 'eski' ? 'Mevcut bina' : ikiBlok ? 'İki blok ortak dönüşüm' : 'Yeni bina taslağı'}`;
  document.getElementById('bilgiKat').textContent = durum.bina === 'eski' ? 'Zemin (dükkân) + 6' : ikiBlok ? 'A: Z+6 geniş · B: Z+4' : genis ? 'Zemin (dükkân) + 6 (geniş taban)' : telafi ? 'Zemin (açık revak + dükkân) + 8 (1 m telafili)' : `Zemin (dükkân) + ${ks}`;
  document.getElementById('bilgiYukseklik').textContent = durum.bina === 'eski' ? '18,90 m (projeden)' : ikiBlok ? 'A: 20,35 m · B: 14,65 m' : `${(3.25 + ks * 2.85).toFixed(2).replace('.', ',')} m (tavan hesap)`;
  document.getElementById('bilgiDaire').textContent = durum.bina === 'eski' ? '24 (kat başı 4) · tapuda 29 bölüm' : ikiBlok ? 'A: 30 konut + 4 dükkân · B: 21 bağımsız bölüm (3 dükkân)' : genis ? '30 (kat başı 5 · +6 satılık) veya 24 (kat başı 4)' : telafi ? '32 (4’lü: +8 satılık · karma: 24 × 3+1 + 8 × 1+1)' : `${ks * 4} (kat başı 4)`;
  document.getElementById('bilgiCephe').textContent = ikiBlok ? 'A: ~24,5 m · B: ~17,6 m (ara 11,9 m)' : genis ? 'yaklaşık 24,5 m (+3,9 m güneye)' : telafi ? 'yaklaşık 20,6 m (Doğu & Kuzey 1 m kolon telafisi)' : 'yaklaşık 20,6 m';
  const planLink = document.querySelector('#binalar a');
  if (planLink) planLink.href = durum.bina === 'yeni' ? `plan.html?kat=${PLAN_ADI[durum.kat] ?? durum.kat}` : 'plan.html';
  for (const d of document.querySelectorAll('[data-anahtar]')) d.setAttribute('aria-pressed', String(String(durum[d.dataset.anahtar]) === d.dataset.deger));
  uyandir();
}
document.querySelector('main').addEventListener('click', (e) => {
  const d = e.target.closest('[data-anahtar]');
  if (!d) return;
  const anahtar = d.dataset.anahtar, onceki = durum.otopark, oncekiKat = durum.kat;
  durum[anahtar] = d.dataset.deger;
  if (anahtar === 'bina' && durum.bina === 'eski') durum.otopark = 'yok';
  goster();
  if (anahtar === 'bina' || durum.otopark !== onceki || (anahtar === 'kat' && (oncekiKat === 'ab' || durum.kat === 'ab'))) boyutla();
});
addEventListener('resize', boyutla);
goster();
boyutla();

document.querySelector('nav').addEventListener('click', (e) => {
  const d = e.target.closest('button');
  if (d) aciyaGit(d.dataset.aci);
});
const panel = document.getElementById('panel'), panelGizle = document.getElementById('panelGizle');
panelGizle.addEventListener('click', () => {
  const kapali = panel.classList.toggle('kapali');
  panelGizle.setAttribute('aria-expanded', String(!kapali));
  panelGizle.textContent = kapali ? '▴ Paneli aç' : '▾ Paneli küçült';
  boyutla();
});
const bilgi = document.getElementById('bilgi'), bilgiAc = document.getElementById('bilgiAc'), bilgiKapat = document.getElementById('bilgiKapat');
function bilgiAyar(acik) {
  bilgi.hidden = !acik;
  bilgiAc.setAttribute('aria-expanded', String(acik));
}
bilgiAc.addEventListener('click', () => bilgiAyar(bilgi.hidden));
bilgiKapat.addEventListener('click', () => bilgiAyar(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !bilgi.hidden) bilgiAyar(false); });
tuval.addEventListener('pointerdown', () => { if (!bilgi.hidden) bilgiAyar(false); uyandir(); }, { passive: true });
tuval.addEventListener('wheel', uyandir, { passive: true });
tuval.addEventListener('touchstart', uyandir, { passive: true });
tuval.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.getElementById('hata').hidden = false; });
tuval.addEventListener('webglcontextrestored', () => { document.getElementById('hata').hidden = true; uyandir(); });
kontrol.addEventListener('change', uyandir);
kontrol.addEventListener('start', () => {
  document.getElementById('ipucu').hidden = true;
  kontrol.autoRotate = false;
  uyandir();
});

setTimeout(() => { document.getElementById('ipucu').hidden = true; }, 5000);

let cizildi = false;
cizici.setAnimationLoop(() => {
  /* ilk kare her durumda çizilir: arka sekmede açılan sayfa boş kalmasın */
  if (cizildi && !kontrol.autoRotate && performance.now() - sonHareket > 1200) return;
  cizildi = true;
  kontrol.update();
  /* karşıdaki bina kameranın önüne geçecekse gizle */
  const k = kamera.position, onunde = k.z > Z0 + 14 && k.y < 45 && Math.abs(k.x) < 60;
  for (const m of karsi) m.visible = !onunde && durum.otopark === 'yok';
  if (durum.otopark === 'yok') {
    const ikiBlok = durum.bina === 'yeni' && durum.kat === 'ab';
    for (const [x, z, en, boy, tepe, grup] of komsuKutulari) {
      if (grup === 'karsi' && onunde) continue;
      if (grup === 'eskiB' && ikiBlok) continue;
      if (grup === 'yab' && !ikiBlok) continue;
      if (k.y < tepe && Math.abs(k.x - x) < en && Math.abs(k.z - z) < boy) { k.y = tepe; kamera.lookAt(kontrol.target); }
    }
  }
  if (isle) isle.render(); else cizici.render(sahne, kamera);
  hizaYaz();
});
