/* Yeni bina taslağı.
   n = normal kat sayısı; sec.plan = o seçeneğin kat planı (planveri.js SENARYOLAR).
   Normal katların gövdesi, balkonları, pencereleri ve balkon kapıları plandan kurulur.
   Planı olmayan B Blok yalnız pencereli düz kitledir.
   Zarf: bugünkü bina (X0, Z0). Zemin CIKMA kadar içeride. */
import { katGeometrisi, planArac } from './planbina.js';

export function yeniBinaKur(a, n, uzama = 0, sec = {}) {
  const { THREE, RoundedBoxGeometry, mat, M, rast, X0, Z0, D, CIKMA } = a;
  const { bazX0 = X0, merkezX = 0, ad = 'BUKET APT 69', bBlok = false, telafi = false } = sec;
  const hx = bazX0 + uzama / 2, dx = merkezX - uzama / 2;
  const ekle = (ad, g) => { if (dx) g.translate(dx, 0, 0); a.ekle(ad, g); };
  const kutu = (ad, x, y, z, w, h, d, ry = 0) => a.kutu(ad, x + dx, y, z, w, h, d, ry);
  const cephe = (ox, oz, rx, rz, nx, nz) => a.cephe(ox + dx, oz, rx, rz, nx, nz);
  const prizma = (ad, sekil, y, h) => {
    const g = new THREE.ExtrudeGeometry(sekil, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); g.translate(dx, y, 0); a.ekle(ad, g);
  };
  const yapraklar = (x, y, z, r, m, boy) => a.yapraklar(x + dx, y, z, r, m, boy);
  const kiremitCati = (cx, cz, w, d, y, ic, h) => a.kiremitCati(cx + dx, cz, w, d, y, ic, h);
  const tabela = (c, s, y, o, w, h, yazi, zemin, renk) => a.tabela(c, s, y, o, w, h, yazi, zemin, renk);
  const YZ = 3.25, YK = 2.85, tepe = YZ + n * YK;
  const bx = hx - CIKMA, bz = Z0 - CIKMA, arkaZ = -Z0;
  const bx1 = telafi ? bx + 1 : bx, bz1 = telafi ? bz + 1 : bz;

  if (!M.ysiva) {
    mat('ysiva', 0xf1ebdf, { map: a.puruz }, 3);
    mat('ytas', 0xcda86c, { map: a.puruz }, 3);
    mat('ysove', 0xfaf8f2, { roughness: .6 });
    mat('yant', 0x33373c, { roughness: .45, metalness: .35 });
    mat('ahsap', 0x9a6b42, { roughness: .6 });
    mat('camk', 0x9cc3d8, { transparent: true, opacity: .34, roughness: .05, metalness: .5 });
    mat('yvit', 0xb8cdd6, { transparent: true, opacity: .2, roughness: .04, metalness: .6 });
    mat('yic', 0xf3d9ae, { emissive: 0xffbf73, emissiveIntensity: .38 });
    mat('ypanel', 0x1d2f55, { roughness: .2, metalness: .7 });
  }

  const tabelalar = [];
  const silindir = (ad, x, y, z, r, h) => {
    const g = new THREE.CylinderGeometry(r, r, h, 10); g.translate(x, y, z); ekle(ad, g);
  };
  const yuvarlak = (ad, x0, x1, y0, y1, z0, z1, r) => {
    const g = new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 4, r);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); ekle(ad, g);
  };
  const blok = (ad, x0, x1, y0, y1, z0, z1) => kutu(ad, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);

  /* ön köşeleri yuvarlatılmış U biçimli dış hat (x, z) */
  const yol = (hx, zOn, r) => {
    const p = [[-hx, arkaZ + .02]];
    for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI / 2; p.push([-hx + r - r * Math.cos(t), zOn - r + r * Math.sin(t)]); }
    for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI / 2; p.push([hx - r + r * Math.sin(t), zOn - r + r * Math.cos(t)]); }
    p.push([hx, arkaZ + .02]);
    return p;
  };
  const sekil = (p) => new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)));
  const R = n <= 6 ? .5 : 1.4;
  const plak = (ad, y, h, ic = 0) => prizma(ad, sekil(yol(hx - ic, Z0 - ic, R - ic)), y, h);

  /* söveli, doğramalı pencere; panel: kayar ahşap güneş kırıcı (-1 sol, +1 sağ) */
  const pencere = (c, s, y, w, h, panel = 0) => {
    c.kutu('yant', s, y, .02, w, h, .08);
    const m = Math.max(2, Math.round(w / 1.05)), p = (w - .06) / m;
    for (let i = 0; i < m; i++) {
      const sx = s - w / 2 + .03 + p * (i + .5);
      c.kutu('cam', sx, y, .065, p - .06, h - .1, .02);
      if (rast() < .5) c.kutu(rast() < .6 ? 'perde' : 'perde2', sx + (rast() - .5) * p * .3, y, .08, p * (.25 + rast() * .45), h - .14, .006);
    }
    for (const dy of [h / 2 + .05, -h / 2 - .05]) c.kutu('ysove', s, y + dy, .11, w + .2, .1, .22);
    for (const ds of [-w / 2 - .05, w / 2 + .05]) c.kutu('ysove', s + ds, y, .11, .1, h, .22);
    if (panel) {
      const orta = s + panel * (w / 2 - .34);
      for (let i = 0; i < 6; i++) c.kutu('ahsap', orta - .35 + i * .14, y, .25, .08, h + .16, .05);
      c.kutu('yant', s, y + h / 2 + .13, .25, w + .2, .05, .07);
    }
  };
  /* balkon kapısı: tabandan tavana sürme doğrama */
  const kapi = (c, s, y, w) => {
    c.kutu('yant', s, y + 1.3, .02, w, 2.36, .07);
    const m = Math.round(w / .85), p = (w - .08) / m;
    for (let i = 0; i < m; i++) {
      const sx = s - w / 2 + .04 + p * (i + .5);
      c.kutu('cam', sx, y + 1.3, .06, p - .06, 2.24, .02);
      if (rast() < .35) c.kutu('perde', sx, y + 1.3, .074, p * .6, 2.2, .006);
    }
  };
  /* balkonda saksı ya da masa-sandalye; c balkon kenarının cephesi (planda, kaydırmasız) */
  const esya = (c, en, y) => {
    const tur = rast(), sm = en / 2;
    if (tur < .42) {
      c.kutu('yant', sm, y + .25, -.45, .7, .34, .28);
      const [x, z] = c.nokta(sm, -.45);
      a.yapraklar(x, y + .58, z, .34, 70, .09);
    } else if (tur < .62 && en > 1.8) {
      const [x, z] = c.nokta(sm, -.55);
      for (const [r, h, yy] of [[.3, .05, .7], [.04, .6, .4]]) {
        const g = new THREE.CylinderGeometry(r, r, h, 10); g.translate(x, y + yy, z); a.ekle(r > .1 ? 'ysove' : 'yant', g);
      }
      for (const d of [-.55, .55]) c.kutu('ahsap', sm + d, y + .48, -.55, .36, .08, .36), c.kutu('ahsap', sm + d * 1.3, y + .72, -.55, .06, .44, .36);
    }
  };
  /* cam korkuluk: düz parça */
  const korkuluk = (c, s0, s1, y, o) => {
    const w = s1 - s0, m = (s0 + s1) / 2;
    c.kutu('camk', m, y + .7, o, w, .86, .025);
    c.kutu('yant', m, y + 1.16, o, w, .05, .07);
    if (w < .3) return;                        /* yuvarlak köşe parçalarında dikme yok */
    for (let s = s0; s <= s1 + .01; s += w / Math.max(1, Math.round(w / 1.4))) c.kutu('yant', s, y + .7, o, .035, .9, .05);
  };
  /* düşey ahşap lamel perde */
  const lamel = (c, s, o, w, y0, y1) => {
    const m = Math.round(w / .2);
    for (let i = 0; i <= m; i++) c.kutu('ahsap', s - w / 2 + (w * i) / m, (y0 + y1) / 2, o, .07, y1 - y0, .16);
  };

  /* ---------- zemin: dükkân vitrinleri, giriş ---------- */
  blok('ysiva', -bx, bx - 1.6, 0, YZ, arkaZ, bz - 1.6);
  blok('kaldirim', -bx, bx1, .02, .1, arkaZ, bz1);
  if (telafi) {
    /* PAİY 5/30-b açık kolonat: dükkânlar geride, kolonlar +1 m sınırda temele iner */
    for (const x of [-bx + .275, -4.6, 4.6, bx1 - .275]) blok('ytas', x - .275, x + .275, 0, YZ, bz1 - .55, bz1);
    for (const z of [bz1 - 5.1, bz1 - 10.2, bz1 - 15.3, arkaZ + .275]) blok('ytas', bx1 - .55, bx1, 0, YZ, z - .275, z + .275);
    blok('ysove', -bx, bx1, YZ - .18, YZ, bz, bz1);
    blok('ysove', bx, bx1, YZ - .18, YZ, arkaZ, bz);
  }
  blok('yic', -bx + .2, -1.7, .1, 2.8, bz - 1.6, bz - 1.56);
  blok('yic', 1.7, bx - 1.56, .1, 2.8, bz - 1.6, bz - 1.56);
  blok('yic', bx - 1.6, bx - 1.56, .1, 2.8, arkaZ + .6, bz - 1.6);
  const dukkanEsya = (uzama > 0 ? [-9.2, -7.4, -5.6, -3.4, 3, 4.6, 6.4] : [-7.4, -5.6, -3.4, 3, 4.6, 6.4]).filter((x) => x > -bx + .6 && x < bx - 1.7);
  for (const x of dukkanEsya) {
    blok('ahsap', x, x + 1.1, .1, .95 + rast() * .9, bz - 1.5, bz - 1.1);
    blok('ysove', x + .1, x + .8, 1.0, 1.05, bz - .9, bz - .5);
  }
  const zOn = cephe(-bx, bz, 1, 0, 0, 1), zKuzey = cephe(bx, bz, 0, -1, 1, 0);
  const vitrin = (c, s0, s1) => {
    const w = s1 - s0, m = (s0 + s1) / 2;
    c.kutu('yvit', m, 1.4, -.06, w, 2.6, .03);
    const k = Math.max(1, Math.round(w / 1.7));
    for (let i = 0; i <= k; i++) c.kutu('yant', s0 + (w * i) / k, 1.4, -.05, .07, 2.64, .09);
    c.kutu('yant', m, .1, -.05, w, .18, .1);
    c.kutu('yant', m, 2.98, .02, w, .54, .14);
  };
  vitrin(zOn, .5, bx - 1.75);
  vitrin(zOn, bx + 1.75, 2 * bx - .5);
  vitrin(zKuzey, .5, D - CIKMA - .5);
  /* taş kaplı ayaklar */
  for (const s of [.25, bx - 1.75, bx + 1.75, 2 * bx - .25]) zOn.kutu('ytas', s, YZ / 2, -.08, .5, YZ, .32);
  for (let s = 5.4; s < D - CIKMA; s += 5.1) zKuzey.kutu('ytas', s, YZ / 2, -.08, .5, YZ, .32);
  zKuzey.kutu('ytas', D - CIKMA - .25, YZ / 2, -.08, .5, YZ, .32);
  /* giriş: ahşap duvar, cam kapı, saçak */
  blok('ahsap', -1.55, 1.55, 0, YZ, bz - .9, bz - .75);
  blok('yant', -1.0, 1.0, 0, 2.55, bz - .76, bz - .72);
  for (const x of [-.48, .48]) blok('koyucam', x - .42, x + .42, .08, 2.45, bz - .72, bz - .7), blok('ysove', x - Math.sign(x) * .34 - .02, x - Math.sign(x) * .34 + .02, .9, 1.6, bz - .69, bz - .65);
  blok('yic', -1.55, 1.55, 2.62, 2.7, bz - .75, bz - .5);
  blok('yant', -2.0, 2.0, 2.78, 2.98, bz - .4, bz + 1.5);
  blok('ahsap', -1.9, 1.9, 2.74, 2.79, bz - .3, bz + 1.4);
  tabelalar.push(tabela(zOn, bx, 3.16, 1.52, 2.8, .36, ad, '#33373c', '#e9c981'));
  tabelalar.push(tabela(zOn, (bx - 1.25) / 2, 2.98, .1, 2.4, .34, 'DÜKKÂN 1', '#33373c', '#f4f1ea'));
  tabelalar.push(tabela(zOn, 2 * bx - (bx - 1.25) / 2, 2.98, .1, 2.4, .34, 'DÜKKÂN 2', '#33373c', '#f4f1ea'));

  /* ---------- normal katlar ---------- */
  if (!sec.plan) {
    /* planı olmayan blok: balkon uydurulmaz, pencereli düz kitle */
    blok('ysiva', -hx, hx, YZ, tepe, arkaZ, Z0);
    const yuzler = [
      [cephe(-hx, Z0, 1, 0, 0, 1), 2 * hx, 4], [cephe(hx, arkaZ, -1, 0, 0, -1), 2 * hx, 4],
      [cephe(hx, Z0, 0, -1, 1, 0), 2 * Z0, 5], [cephe(-hx, arkaZ, 0, 1, -1, 0), 2 * Z0, 5],
    ];
    for (let i = 0; i < n; i++) {
      const y = YZ + i * YK;
      plak('ysove', y - .1, .2, -.03);
      for (const [c, en, adet] of yuzler) for (let k = 0; k < adet; k++) pencere(c, (en * (k + .5)) / adet, y + 1.55, 1.6, 1.4);
    }
  } else {
    /* plan koordinatları sahnede mutlaktır: a.cephe / a.ekle kaydırma yapmaz */
    const P = katGeometrisi(sec.plan), plan = planArac({ THREE, cephe: a.cephe, X0, Z0 });
    for (const g of P.govde) a.prizma('ysiva', plan.sekil(g.dis, g.delikler), YZ, tepe - YZ);
    const balkonOnunde = (q) => P.balkonlar.some((b) => {
      const u = q.u + q.n[0] * .3, v = q.v + q.n[1] * .3;
      return u > b.u0 && u < b.u1 && v > b.v0 && v < b.v1;
    });
    /* cadde yüzünün balkon arkasında kalmayan duvarları taş kaplama */
    const onDuvar = P.duvarlar.filter((d) => d.n[1] < 0 && Math.abs(d.a[0] - d.b[0]) > .4);
    for (const d of onDuvar) for (const { c, en } of plan.parcalar([d.a, d.b])) c.kutu('ytas', en / 2, (YZ + tepe) / 2, .012, en, tepe - YZ, .024);
    /* orta aksta, pencereye değmiyorsa düşey ahşap lamel */
    const uMin = Math.min(...P.zarf[0].map((q) => q[0])), uMax = Math.max(...P.zarf[0].map((q) => q[0])), orta = (uMin + uMax) / 2;
    const ortaDuvar = onDuvar.find((d) => Math.min(d.a[0], d.b[0]) < orta && Math.max(d.a[0], d.b[0]) > orta);
    if (ortaDuvar) {
      const bos = Math.min(.9, ...P.pencereler.filter((q) => q.n[1] < 0 && !balkonOnunde(q)).map((q) => 2 * (Math.abs(q.u - orta) - q.w / 2) - .2));
      const [x, z] = plan.uc([orta, ortaDuvar.a[1]]);
      if (bos > .3) lamel(a.cephe(x - bos / 2, z, 1, 0, 0, 1), bos / 2, .08, bos, YZ, tepe);
    }

    for (let i = 0; i < n; i++) {
      const y = YZ + i * YK;
      /* döşeme alnı: dış hat boyunca beyaz bant */
      for (const halka of P.zarf) plan.serit('ysove', [...halka, halka[0]], y + .02, .24, -.04, .1);
      for (const b of P.balkonlar) {
        a.prizma('ysove', plan.sekil(b.dis), y - .1, .24);
        a.prizma('yant', plan.sekil(b.dis), y - .14, .04);
        const parcalar = b.yollar.flatMap(plan.parcalar);
        for (const { c, en } of parcalar) korkuluk(c, 0, en, y, -.06);
        if (Math.min(b.u1 - b.u0, b.v1 - b.v0) > .9) {
          const { c, en } = parcalar.reduce((m, q) => (q.en > m.en ? q : m));
          esya(c, en, y + .14);
        }
      }
      for (const { a: p, b: q } of P.ayiraclar) {
        for (const { c, en } of plan.parcalar([p, q])) c.kutu('ysiva', en / 2, y + YK / 2, 0, en, YK, .1);
      }
      P.pencereler.forEach((q, k) => {
        const panel = q.n[1] < 0 && !balkonOnunde(q) && q.w > 1.3 && (i + k) % 2 ? (q.u < orta ? -1 : 1) : 0;
        pencere(plan.yuz(q), 0, y + 1.55, q.w, 1.4, panel);
      });
      for (const q of P.kapilar) kapi(plan.yuz(q), 0, y + .14, q.w);
    }
    /* planın zarfı arkada taşabilir: çatı döşemesi onu da örter */
    for (const halka of P.zarf) a.prizma('ysove', plan.sekil(halka), tepe - .05, .32);
  }

  /* ---------- kiremit çatı: saçak döşemesi, dört eğimli yüzey, ortada düz tesisat boşluğu ---------- */
  plak('ysove', tepe - .06, .34, -.04);
  plak('yant', tepe - .1, .04, .1);
  plak('kaldirim', tepe + .28, .04, .35);
  kiremitCati(0, 0, 2 * hx - 1, 2 * Z0 - 1, tepe + .3, Math.min(6.2, hx - 3.0), 2.1);
  /* asansör ve merdiven çıkışı */
  blok('ysiva', -2.2, 2.2, tepe + .3, tepe + 2.7, .2, 3.4);
  blok('yant', -2.35, 2.35, tepe + 2.7, tepe + 2.84, .05, 3.55);
  /* güneş panelleri */
  for (const z of [-3.4, -1.6]) for (const x of [-2.3, 0, 2.3]) {
    const g = new THREE.BoxGeometry(1.8, .06, 1.35); g.rotateX(.5); g.translate(x, tepe + 1.2, z); ekle('ypanel', g);
    blok('yant', x - .03, x + .03, tepe + .3, tepe + 1.2, z - .03, z + .03);
  }
  /* bacalar */
  const bacaOlcek = hx / X0;
  for (const [x, z] of [[-6.6, 4], [6.6, -5], [-4.5, -7.6], [6.2, 4.6]]) {
    const bx0 = x * bacaOlcek;
    blok('ysiva', bx0 - .32, bx0 + .32, tepe + .9, tepe + 2.9, z - .32, z + .32);
    blok('yant', bx0 - .42, bx0 + .42, tepe + 2.9, tepe + 3.02, z - .42, z + .42);
  }

  /* ---------- bahçe duvarı: alçak taş duvar ve ışıklar ---------- */
  const bahce = (c, s0, s1, o) => {
    c.kutu('ytas', (s0 + s1) / 2, .32, o, s1 - s0, .64, .26);
    c.kutu('ysove', (s0 + s1) / 2, .68, o, s1 - s0 + .08, .08, .36);
    for (let s = s0 + 1; s < s1; s += 3) c.kutu('yant', s, .88, o, .1, .36, .1), c.kutu('yic', s, 1.09, o, .14, .08, .14);
  };
  const ON = cephe(-hx, Z0, 1, 0, 0, 1), KUZEY = cephe(hx, Z0, 0, -1, 1, 0), GUNEY = cephe(-hx, -Z0, 0, 1, -1, 0);
  if (bBlok) {
    bahce(ON, 0, hx - 2.4, 2.0); bahce(ON, hx + 2.4, 2 * hx, 2.0); bahce(GUNEY, .5, D, 1.3);
  } else {
    bahce(ON, 0, hx - 2.7, 2.0); bahce(ON, hx + 2.7, 2 * hx - 6.2, 2.0); bahce(KUZEY, 10.4, D, 2.2); bahce(GUNEY, .5, D, 1.3);
    if (uzama > 0) {
      /* genişletilmiş güney cepheye göre kaydırılmış otopark bariyeri */
      for (let i = 0; i < 6; i++) kutu(i % 2 ? 'beyaz' : 'kirmizi', -hx - 5.1 + i * .85, 1.05, Z0 + 1.5, .85, .12, .08);
      kutu('hardal', -hx - .8, .6, Z0 + 1.5, .2, 1.2, .2);
    }
  }

  return tabelalar;
}
