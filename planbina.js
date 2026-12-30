/* Kat planı verisinden (planveri.js) 3B geometrinin ana hatları. Yalnız hesap; three.js gerekmez.
   Birim metre. u: 1997 Sk. (kuzey) yüzünden güneye, v: cadde yüzünden arkaya.
   Yol ve halkalarda dış yön, ilerleme yönü (du, dv) için (-dv, du)'dur. */
const PX = 70.9;                                 /* plan pikseli / m */
const U = (x) => (x - 170) / PX, V = (y) => (y - 128) / PX;
const KAPAMA = 13;                               /* bu kadarın iki katına dek olan boşluk duvardır */
const BAK = 14;                                  /* bir kenarın dışında ne olduğuna bu uzaklıktan bakılır */
const BOSLUK = 40;                               /* tarama alanının kenar payı */

const bellek = new WeakMap();

export function katGeometrisi(senaryo) {
  if (!bellek.has(senaryo)) bellek.set(senaryo, hesapla(senaryo));
  return bellek.get(senaryo);
}

function hesapla({ daireler, sabit }) {
  const odalar = daireler.flatMap((d) => [...d.odalar.ortak, ...d.odalar.a]);
  const balkonOda = odalar.filter((r) => r[0] === 'Balkon');
  const hepsi = [...odalar, ...sabit].filter((r) => r[0] !== 'Işıklık');
  const bosluk = sabit.filter((r) => r[0] === 'Işıklık');

  const x0 = Math.min(...hepsi.map((r) => r[1])) - BOSLUK, y0 = Math.min(...hepsi.map((r) => r[2])) - BOSLUK;
  const W = Math.max(...hepsi.map((r) => r[3])) + BOSLUK - x0, H = Math.max(...hepsi.map((r) => r[4])) + BOSLUK - y0;
  const boya = (a, [, ax, ay, bx, by], deger) => {
    for (let y = ay - y0; y < by - y0; y++) a.fill(deger, y * W + ax - x0, y * W + bx - x0);
  };
  const birlesim = new Uint8Array(W * H);
  for (const r of hepsi) boya(birlesim, r, 1);
  /* duvar aralıklarını kapat, iç boşlukları doldur */
  const zarfA = ters(genislet(ters(genislet(birlesim, W, H, KAPAMA)), W, H, KAPAMA));
  delikDoldur(zarfA, W, H);
  for (const r of bosluk) boya(zarfA, r, 0);
  const govdeA = zarfA.slice();
  for (const r of balkonOda) boya(govdeA, r, 0);

  const oku = (a) => (x, y) => {
    const i = Math.floor(x - x0), j = Math.floor(y - y0);
    return i >= 0 && j >= 0 && i < W && j < H && a[j * W + i] === 1;
  };
  const govdede = oku(govdeA);
  const balkonda = (x, y) => balkonOda.some((r) => x >= r[1] && x < r[3] && y >= r[2] && y < r[4]);
  const m = ([x, y]) => [U(x), V(y)];

  /* ---------- gövde ve dış hat ---------- */
  const halkalar = izle(govdeA, W, H).map((h) => h.map(([x, y]) => [x + x0, y + y0]));
  const dislar = halkalar.filter((h) => alan(h) < 0), delikler = halkalar.filter((h) => alan(h) > 0);
  const govde = dislar.map((dis) => ({
    dis: yuvarla(dis, .25 * PX).map(m),
    delikler: delikler.filter((d) => icinde(dis, d[0])).map((d) => yuvarla(d, .25 * PX).map(m)),
  }));
  const zarf = izle(zarfA, W, H).map((h) => h.map(([x, y]) => [x + x0, y + y0])).filter((h) => alan(h) < 0)
    .map((h) => yuvarla(h, .35 * PX).map(m));

  /* balkona bakmayan (dışarıdan görünen) duvar parçaları */
  const duvarlar = [];
  for (const h of halkalar) h.forEach((a, i) => {
    const b = h[(i + 1) % h.length], boy = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = [(b[0] - a[0]) / boy, (b[1] - a[1]) / boy], n = [-d[1], d[0]];
    for (const [s0, s1] of parcalar(boy, (s) => !balkonda(a[0] + d[0] * s + n[0] * BAK, a[1] + d[1] * s + n[1] * BAK))) {
      duvarlar.push({ a: m([a[0] + d[0] * s0, a[1] + d[1] * s0]), b: m([a[0] + d[0] * s1, a[1] + d[1] * s1]), n });
    }
  });

  /* ---------- balkonlar ---------- */
  const balkonlar = balkonOda.map(([, ax, ay, bx, by]) => {
    /* kenarlar sırayla: ön, kuzey, arka, güney */
    const kenarlar = [[[bx, ay], [ax, ay]], [[ax, ay], [ax, by]], [[ax, by], [bx, by]], [[bx, by], [bx, ay]]];
    const acik = [];
    for (const [p, q] of kenarlar) {
      const boy = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / boy, (q[1] - p[1]) / boy], n = [-d[1], d[0]];
      for (const [s0, s1] of parcalar(boy, (s) => {
        const x = p[0] + d[0] * s + n[0] * BAK, y = p[1] + d[1] * s + n[1] * BAK;
        return !govdede(x, y) && !balkonda(x, y);
      })) acik.push([[p[0] + d[0] * s0, p[1] + d[1] * s0], [p[0] + d[0] * s1, p[1] + d[1] * s1]]);
    }
    const R = .35 * PX;
    const ayni = (p, q) => Math.abs(p[0] - q[0]) < 1.5 && Math.abs(p[1] - q[1]) < 1.5;
    /* uç uca gelen açık kenarlar tek yol olur; köşeler yuvarlanır */
    const zincir = [];
    for (const [p, q] of acik) {
      const son = zincir.at(-1);
      if (son && ayni(son.at(-1), p)) son.push(q); else zincir.push([p, q]);
    }
    if (zincir.length > 1 && ayni(zincir.at(-1).at(-1), zincir[0][0])) zincir[0] = [...zincir.pop(), ...zincir[0].slice(1)];
    const yollar = zincir.map((z) => yuvarlaYol(z, R).map(m));
    /* döşeme: iki yanı da açık köşeler yuvarlak */
    const koseler = [[bx, ay], [ax, ay], [ax, by], [bx, by]];
    const dis = koseler.flatMap((k, i) => {
      /* yarıçap, korkuluk yolundakiyle aynı olsun */
      for (const z of zincir) for (let j = 1; j < z.length - 1; j++) if (ayni(z[j], k)) {
        const r = Math.min(R, uzun(z[j - 1], k) / 2, uzun(k, z[j + 1]) / 2);
        return yay(koseler[(i + 3) % 4], k, koseler[(i + 1) % 4], r);
      }
      return [k];
    }).map(m);
    return { u0: U(ax), v0: V(ay), u1: U(bx), v1: V(by), yollar, dis };
  });

  /* yan yana değen iki balkonun arasındaki perde duvar */
  const ayiraclar = [];
  for (const [, , ay, bx, by] of balkonOda) for (const [, cx, cy, , dy] of balkonOda) {
    const u0 = Math.max(ay, cy), u1 = Math.min(by, dy);
    if (Math.abs(cx - bx) <= 2 && u1 - u0 > 6) ayiraclar.push({ a: m([bx, u0]), b: m([bx, u1]) });
  }

  /* ---------- pencere ve balkon kapıları ---------- */
  const yuzeOturt = ([ax, ay, bx, by]) => {
    const yatay = ay === by, orta = [(ax + bx) / 2, (ay + by) / 2], boy = Math.abs(yatay ? bx - ax : by - ay);
    const nokta = (s, c) => (yatay ? [s, c] : [c, s]);       /* s duvar boyunca, c duvara dik */
    const sm = orta[yatay ? 0 : 1], c0 = orta[yatay ? 1 : 0];
    for (let k = 0; k <= 24; k++) for (const c of k ? [c0 - k, c0 + k] : [c0]) {
      const once = govdede(...nokta(sm, c - 1)), sonra = govdede(...nokta(sm, c));
      if (once === sonra) continue;
      const yon = sonra ? -1 : 1;                              /* dışarı: gövde olmayan taraf */
      const n = yatay ? [0, yon] : [yon, 0];
      const p = nokta(sm, c);
      return { u: U(p[0]), v: V(p[1]), w: boy / PX, n, px: p };
    }
    return null;
  };
  const temiz = ({ u, v, w, n }) => ({ u, v, w, n });
  const pencereler = daireler.flatMap((d) => d.pencereler ?? []).map(yuzeOturt).filter(Boolean).map(temiz);
  const kapilar = daireler.flatMap((d) => [...(d.kapilar ?? []), ...(d.balkonKapi ?? [])])
    .map(yuzeOturt)
    .filter((k) => k && balkonda(k.px[0] + k.n[0] * 8, k.px[1] + k.n[1] * 8))
    .map(temiz);

  return { govde, zarf, duvarlar, balkonlar, ayiraclar, pencereler, kapilar };
}

/* ---------- sahne yardımcıları: plan (u, v) → (x, z) ---------- */
export function planArac({ THREE, cephe, X0, Z0 }) {
  const uc = ([u, v]) => [X0 - u, Z0 - v];
  const sekil = (halka, delikler = []) => {
    const yol = (h) => h.map((p) => { const [x, z] = uc(p); return new THREE.Vector2(x, -z); });
    const s = new THREE.Shape(yol(halka));
    s.holes = delikler.map((d) => new THREE.Path(yol(d)));
    return s;
  };
  /* yolun her parçası için cephe: s parça başından, o dışarı */
  const parcalar = (yol) => yol.slice(1).map((b, i) => {
    const [ax, az] = uc(yol[i]), [bx, bz] = uc(b), en = Math.hypot(bx - ax, bz - az), rx = (bx - ax) / en, rz = (bz - az) / en;
    return { c: cephe(ax, az, rx, rz, -rz, rx), en };
  });
  const serit = (ad, yol, y, h, o, kalin) => {
    for (const { c, en } of parcalar(yol)) c.kutu(ad, en / 2, y, o, en + kalin / 2, h, kalin);
  };
  /* pencere ya da kapının duvarı: s = 0 açıklığın ortası */
  const yuz = ({ u, v, n }) => { const [x, z] = uc([u, v]); return cephe(x, z, -n[1], n[0], -n[0], -n[1]); };
  return { uc, sekil, parcalar, serit, yuz };
}

/* ---------- tarama yardımcıları ---------- */
function ters(a) { const o = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] ^ 1; return o; }

/* kare yapı elemanıyla genişletme (yatay, sonra düşey kayan pencere) */
function genislet(a, W, H, r) {
  const gecis = (kaynak, adet, boy, atla, adim) => {
    const o = new Uint8Array(W * H);
    for (let k = 0; k < adet; k++) {
      const bas = k * atla;
      let say = 0;
      for (let i = 0; i < r && i < boy; i++) say += kaynak[bas + i * adim];
      for (let i = 0; i < boy; i++) {
        if (i + r < boy) say += kaynak[bas + (i + r) * adim];
        if (i - r - 1 >= 0) say -= kaynak[bas + (i - r - 1) * adim];
        o[bas + i * adim] = say > 0 ? 1 : 0;
      }
    }
    return o;
  };
  return gecis(gecis(a, H, W, W, 1), W, H, 1, W);
}

/* kenardan ulaşılamayan boş hücreler gövdeye katılır */
function delikDoldur(a, W, H) {
  const disari = new Uint8Array(W * H), yigin = [0];
  disari[0] = 1;
  while (yigin.length) {
    const i = yigin.pop(), x = i % W;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
      if (j >= 0 && j < W * H && !disari[j] && !a[j]) { disari[j] = 1; yigin.push(j); }
    }
  }
  for (let i = 0; i < a.length; i++) if (!disari[i]) a[i] = 1;
}

/* dolu hücrelerin sınır halkaları (köşe listesi) */
function izle(a, W, H) {
  const d = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? a[y * W + x] : 0);
  const kenar = [];
  for (let y = 0; y <= H; y++) {
    let bas = 0, tur = 0;
    for (let x = 0; x <= W; x++) {
      const t = x < W ? d(x, y) - d(x, y - 1) : 0;          /* 1: dolu altta, -1: dolu üstte */
      if (t !== tur) {
        if (tur === 1) kenar.push([[x, y], [bas, y]]);
        if (tur === -1) kenar.push([[bas, y], [x, y]]);
        bas = x; tur = t;
      }
    }
  }
  for (let x = 0; x <= W; x++) {
    let bas = 0, tur = 0;
    for (let y = 0; y <= H; y++) {
      const t = y < H ? d(x, y) - d(x - 1, y) : 0;          /* 1: dolu sağda, -1: dolu solda */
      if (t !== tur) {
        if (tur === 1) kenar.push([[x, bas], [x, y]]);
        if (tur === -1) kenar.push([[x, y], [x, bas]]);
        bas = y; tur = t;
      }
    }
  }
  const baslayan = new Map();
  for (const k of kenar) {
    const a0 = k[0].join();
    if (!baslayan.has(a0)) baslayan.set(a0, []);
    baslayan.get(a0).push(k);
  }
  const kullanildi = new Set(), halkalar = [];
  for (const ilk of kenar) {
    if (kullanildi.has(ilk)) continue;
    const h = [];
    for (let k = ilk; k && !kullanildi.has(k); k = baslayan.get(k[1].join())?.find((s) => !kullanildi.has(s))) {
      kullanildi.add(k); h.push(k[0]);
    }
    /* aynı doğrultudaki ara köşeleri at */
    halkalar.push(h.filter((p, i) => {
      const o = h[(i + h.length - 1) % h.length], s = h[(i + 1) % h.length];
      return !((o[0] === p[0] && p[0] === s[0]) || (o[1] === p[1] && p[1] === s[1]));
    }));
  }
  return halkalar;
}

const alan = (h) => h.reduce((t, [x, y], i) => { const [a, b] = h[(i + 1) % h.length]; return t + x * b - a * y; }, 0) / 2;

function icinde(h, [x, y]) {
  let ic = false;
  for (let i = 0, j = h.length - 1; i < h.length; j = i++) {
    const [xi, yi] = h[i], [xj, yj] = h[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ic = !ic;
  }
  return ic;
}

const uzun = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);

/* A-B-C köşesinde B'yi en çok r yarıçaplı yayla değiştirir */
function yay(a, b, c, r) {
  const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
  const k = Math.min(r, l1 / 2, l2 / 2);
  const p = [b[0] + ((a[0] - b[0]) / l1) * k, b[1] + ((a[1] - b[1]) / l1) * k];
  const q = [b[0] + ((c[0] - b[0]) / l2) * k, b[1] + ((c[1] - b[1]) / l2) * k];
  return Array.from({ length: 7 }, (_, i) => {
    const t = i / 6, s = 1 - t;
    return [s * s * p[0] + 2 * s * t * b[0] + t * t * q[0], s * s * p[1] + 2 * s * t * b[1] + t * t * q[1]];
  });
}

/* kapalı halkada yalnız dışa dönük köşeleri yuvarlar */
function yuvarla(h, r) {
  return h.flatMap((b, i) => {
    const a = h[(i + h.length - 1) % h.length], c = h[(i + 1) % h.length];
    const capraz = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    return capraz < 0 ? yay(a, b, c, r) : [b];
  });
}

/* açık yolda ara köşeleri yuvarlar */
function yuvarlaYol(z, r) {
  return z.flatMap((b, i) => (i === 0 || i === z.length - 1 ? [b] : yay(z[i - 1], b, z[i + 1], r)));
}

/* 0..boy aralığında kosul(s) sağlanan parçalar (çok kısa olanlar atılır) */
function parcalar(boy, kosul) {
  const sonuc = [];
  let bas = null;
  const n = Math.ceil(boy);
  for (let i = 0; i <= n; i++) {
    const s = Math.min(boy, i), tamam = i < n && kosul(Math.min(boy - .5, i + .5));
    if (tamam && bas === null) bas = s;
    if (!tamam && bas !== null) { if (s - bas > 6) sonuc.push([bas, s]); bas = null; }
  }
  return sonuc;
}
