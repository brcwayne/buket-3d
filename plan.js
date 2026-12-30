const ISLAK = new Set(['Banyo', 'WC']);
const paramKat = new URLSearchParams(location.search).get('kat') || '6';
let senaryoKey = Object.hasOwn(SENARYOLAR, paramKat) ? paramKat : '6';
/* 0 = varsayılan, 1 = alternatif tip */
const secim = Array.from({ length: 8 }, () => Array(9).fill(0));
let kat = 1;

const trSayi = (v) => v.toFixed(1).replace('.', ',');
function netAlan(d, sec) {
  let toplam = 0, kiler = 0;
  for (const o of [...d.odalar.ortak, ...d.odalar[sec === 0 ? 'a' : 'b']]) {
    if (o[0] === 'Balkon' || !o[5]) continue;
    toplam += o[5];
    if (o[0] === 'Kiler') kiler += o[5];
  }
  return { toplam, kiler, kilerHaric: toplam - kiler };
}

const NS = 'http://www.w3.org/2000/svg';
function el(ad, ozellik, ust) {
  const e = document.createElementNS(NS, ad);
  for (const [k, v] of Object.entries(ozellik)) e.setAttribute(k, v);
  ust?.append(e);
  return e;
}
function oda(g, [ad, x0, y0, x1, y1, m2], sinif, yukari = false) {
  el('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, class: sinif }, g);
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + (yukari ? -34 : 0);
  if (ad === 'Hol' || ad === 'Kiler' || w < 50 || h < 50) return;
  if (w < 105) {
    const dondur = h > w * 1.4 && ad.length * 12 > w;
    const t = el('text', { x: cx, y: cy + 8, class: 'kucuk', ...(dondur ? { transform: `rotate(-90 ${cx} ${cy})` } : {}) }, g);
    t.textContent = ad;
    return;
  }
  const t = el('text', { x: cx, y: cy }, g);
  const satirlar = ad.length * 17 > w ? ad.split(' ').reduce((l, k) => (l.length && (l.at(-1) + ' ' + k).length * 17 <= w ? l.splice(-1, 1, l.at(-1) + ' ' + k) : l.push(k), l), []) : [ad];
  if (m2 && h >= 72) satirlar.push(`${trSayi(m2)} m²`);
  satirlar.forEach((s, i) => { el('tspan', { x: cx, dy: i ? 32 : -(satirlar.length - 1) * 16 + 10 }, t).textContent = s; });
}

const svg = document.getElementById('kat');
const katSec = document.getElementById('katSec');
const alanPanel = document.getElementById('alanPanel');

function katDugmeleriKur() {
  const sn = SENARYOLAR[senaryoKey];
  katSec.replaceChildren();
  for (let k = 1; k <= sn.kat; k++) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.kat = k; b.textContent = `${k}. kat`;
    b.addEventListener('click', () => { kat = k; ciz(); });
    katSec.append(b);
  }
}

function ciz() {
  const sn = SENARYOLAR[senaryoKey];
  const yak = (sn.cikmasiz || sn.genis || sn.yeni) ? '~' : '';
  kat = Math.min(kat, sn.kat);
  svg.setAttribute('viewBox', sn.viewBox);
  svg.replaceChildren();

  if (sn.ikiBlok) {
    el('rect', { x: 150, y: 112, width: 3880, height: 1656, class: 'bodrumSinir' }, svg);
    el('text', { x: 2090, y: 1814, class: 'bodrumEtiket' }, svg).textContent = 'Mavi kesik çizgi: A+B Blok altı tek ortak 1 bodrum otopark (~33–40 araç) + Sığınak (md. 14/2)';
    el('rect', { x: 1924, y: 140, width: 820, height: 1594, class: 'ortakBahce' }, svg);
    const bt = el('text', { x: 2334, y: 880, class: 'bahceEtiket' }, svg);
    ['Ortak Bahçe', '11,9 m ara (>8 m)', 'Altında ortak bodrum', 'otopark & rampa'].forEach((s, idx) => {
      el('tspan', { x: 2334, dy: idx ? 48 : 0 }, bt).textContent = s;
    });
    el('text', { x: 900, y: 102, class: 'blokEtiket' }, svg).textContent = 'A BLOK (No: 69 · Z+6 geniş · 30 daire)';
    el('text', { x: 3386, y: 102, class: 'blokEtiket' }, svg).textContent = 'B BLOK (No: 67 · Z+4)';
    /* B Blok’un iç planı elimizde yok: yalnız kütle gösterilir */
    el('rect', { x: 2762, y: 128, width: 1248, height: 1618, class: 'catiKotu' }, svg);
    const ct = el('text', { x: 3386, y: 860, class: 'yon' }, svg);
    ['Zemin + 4 kat', '21 bağımsız bölüm (3’ü dükkân)', 'İç planı çizilmedi'].forEach((satir, idx) => {
      el('tspan', { x: 3386, dy: idx ? 72 : 0 }, ct).textContent = satir;
    });
  }
  if (sn.cikmasiz) {
    el('rect', { x: 170, y: 128, width: 1460, height: 1618, class: 'eskiSinir' }, svg);
    el('text', { x: sn.genis ? sn.viewBoxW / 2 : 900, y: 112, class: 'sinirEtiket' }, svg).textContent = 'Kesik çizgi: eski Z+6 çıkma sınırı' + (sn.genis ? ` · duvar güneye ${sn.ek}` : '') + (sn.tasma ? ' · sarı şerit: 1 m kolonlu taşma' : '');
  }
  if (sn.genis && !sn.cikmasiz) {
    el('line', { x1: 1630, y1: 128, x2: 1630, y2: 1746, class: 'eskiSinir' }, svg);
    el('text', { x: sn.ikiBlok ? 1710 : 1630, y: sn.ikiBlok ? 102 : 112, class: 'sinirEtiket' }, svg).textContent = sn.ikiBlok ? 'Eski güney (+3,9 m)' : 'Eski güney sınırı (+3,9 m büyüme →)';
  }

  if (sn.guney) {
    el('text', { x: 1600, y: 112, class: 'sinirEtiket' }, svg).textContent = 'Bugünkü güney cephe (+1,2 m →)';
  }

  const ortaX = sn.viewBoxW / 2;
  const sagX = sn.viewBoxW - 45;
  el('text', { x: ortaX, y: 58, class: 'yon' }, svg).textContent = 'Cadde · Muharrem Candaş Sk. (Doğu)';
  el('text', { x: ortaX, y: sn.ikiBlok ? 1898 : 1840, class: 'yon' }, svg).textContent = 'Arka parsel sınırı (Batı)';
  el('text', { x: 68, y: 950, class: 'yon', transform: 'rotate(-90 68 950)' }, svg).textContent = '1997. Sk. (Kuzey)';
  el('text', { x: sagX, y: 950, class: 'yon', transform: `rotate(90 ${sagX} 950)` }, svg).textContent = sn.ikiBlok ? 'Güney parsel sınırı' : 'Ortak bahçe · B Blok (Güney)';

  const katNetleri = [];
  sn.daireler.forEach((d, i) => {
    const s = secim[kat - 1][i];
    const tur = d.tipler[s];
    const net = netAlan(d, s);
    const baz = d.bazIndex != null ? netAlan(DAIRELER_6[d.bazIndex], 0) : null;
    katNetleri.push({ d, s, tur, net, baz, i });
    const g = el('g', { class: `daire d${i}`, role: 'button', tabindex: 0, 'data-daire': i, 'aria-label': `${d.ad} daire, ${tur}+1, net ${trSayi(net.toplam)} metrekare. Değiştirmek için dokunun.` }, svg);
    for (const o of d.odalar.ortak) {
      const yukari = sn.cikmasiz && o[0] === 'Salon' && (o[4] - o[2]) < 295 && (o[3] - o[1]) <= 400;
      oda(g, o, ISLAK.has(o[0]) ? 'islak' : o[0] === 'Balkon' ? 'balkon' : 'oda', yukari);
    }
    for (const o of d.odalar[s === 0 ? 'a' : 'b']) oda(g, o, s === 0 ? 'oda' : 'degisen');
  });

  const sabitG = el('g', { class: 'sabit' }, svg);
  for (const s of sn.sabit) oda(sabitG, s, s[0] === 'Işıklık' ? 'isiklik' : 'cekirdek');

  /* pencere ve kapılar duvarların üstüne çizilir (yalnız bunları tanımlayan planlarda) */
  const acikG = el('g', { 'aria-hidden': 'true', 'pointer-events': 'none' }, svg);
  for (const [x, y, width, height] of sn.tasma ?? []) el('rect', { x, y, width, height, class: 'tasma' }, acikG);
  if (sn.guney) el('line', { x1: 1636, y1: 128, x2: 1636, y2: 1508, class: 'eskiSinir' }, acikG);
  for (const { d, s } of katNetleri) {
    for (const [x1, y1, x2, y2] of d.pencereler ?? []) el('line', { x1, y1, x2, y2, class: 'pencere' }, acikG);
    for (const [x1, y1, x2, y2, yon, giris] of (s ? d.kapilarB : d.kapilar) ?? []) {
      el('line', { x1, y1, x2, y2, class: 'kapi' }, acikG);
      const L = x2 - x1 + (y2 - y1);
      if (L > 80) continue; /* geniş açıklık: kanat yok */
      /* kanat + açılış yayı, gidilen odaya doğru */
      const dik = x1 === x2;
      const ux = dik ? x1 + yon * L : x1, uy = dik ? y1 : y1 + yon * L;
      const yay = dik ? (yon > 0 ? 0 : 1) : (yon > 0 ? 1 : 0);
      el('path', { d: `M ${x1} ${y1} L ${ux} ${uy} A ${L} ${L} 0 0 ${1 - yay} ${x2} ${y2}`, class: giris ? 'kanat giris' : 'kanat' }, acikG);
    }
  }
  for (const [x1, y1, x2, y2] of sn.sabitKapi ?? []) el('line', { x1, y1, x2, y2, class: 'kapi' }, acikG);
  if (sn.sabitKapi) { /* oda adları kapı yaylarının üstünde kalsın; dokunma alttaki odaya geçer */
    el('g', { class: 'etiket', 'pointer-events': 'none' }, svg).append(...svg.querySelectorAll('.daire text, .sabit text'));
  }

  katNetleri.forEach(({ d, tur, net }) => {
    const [tx, ty] = d.tipPos;
    el('text', { x: tx, y: ty, class: 'tip' }, svg).textContent = `${tur}+1`;
    el('text', { x: tx, y: ty + 45, class: 'netEtiket' }, svg).textContent = `${yak}${trSayi(net.toplam)} m² net`;
  });

  /* dinamik tablo başlığı ve bütün katlar toplamı */
  const theadRow = document.createElement('tr');
  const basliklar = ['Kat', ...sn.daireler.map((d) => d.ad), 'Kat neti'];
  for (const h of basliklar) {
    const th = document.createElement('th'); th.textContent = h; theadRow.append(th);
  }
  document.querySelector('#ozetTablo thead').replaceChildren(theadRow);

  let binaToplam = 0;
  const satirlar = [];
  for (let k = 0; k < sn.kat; k++) {
    const rowSec = secim[k];
    const tr = document.createElement('tr');
    const kTop = sn.daireler.reduce((a, d, i) => a + netAlan(d, rowSec[i]).toplam, 0);
    binaToplam += kTop;
    const tipler = sn.daireler.map((d, i) => `${d.tipler[rowSec[i]]}+1`);
    for (const v of [`${k + 1}.`, ...tipler, `${yak}${trSayi(kTop)} m²`]) tr.insertCell().textContent = v;
    satirlar.push(tr);
  }
  document.querySelector('#ozetTablo tbody').replaceChildren(...satirlar.reverse());

  /* sağdaki / alttaki net m² paneli */
  const katToplam = katNetleri.reduce((a, x) => a + x.net.toplam, 0);
  const bazToplam = DAIRELER_6.reduce((a, d) => a + netAlan(d, 0).toplam, 0);
  const baslik = document.createElement('h2');
  baslik.textContent = `${kat}. kat · Net m² (balkon hariç)`;
  const kartlar = katNetleri.map(({ d, tur, net, baz, i }) => {
    const kart = document.createElement('div');
    kart.className = `alanKart d${i}`;
    const ust = document.createElement('div'); ust.className = 'alanUst';
    const adSpan = document.createElement('span'); adSpan.textContent = `${d.ad} · ${tur}+1`;
    const deg = document.createElement('strong'); deg.className = 'alanDeger'; deg.textContent = `${yak}${trSayi(net.toplam)} m²`;
    ust.append(adSpan, deg);
    const pay = (net.toplam / katToplam) * 100;
    const detay = document.createElement('div'); detay.className = 'alanDetay';
    if (baz) {
      const eskiPay = (baz.toplam / bazToplam) * 100;
      detay.textContent = (sn.cikmasiz || sn.genis || sn.yeni)
        ? `Kiler hariç ${yak}${trSayi(net.kilerHaric)} m² · Kat payı %${trSayi(pay)} (eski %${trSayi(eskiPay)})`
        : `Kiler hariç ${trSayi(net.kilerHaric)} m² · Kat payı %${trSayi(pay)}`;
    } else {
      detay.textContent = `Kat payı %${trSayi(pay)} · ~${d.brut} m² brüt (<80 m² otopark dilimi)`;
    }
    kart.append(ust, detay);
    if (baz && (sn.cikmasiz || sn.genis || sn.yeni)) {
      const fark = net.toplam - baz.toplam;
      const yuzde = Math.round((fark / baz.toplam) * 100);
      const fEl = document.createElement('div'); fEl.className = `alanFark${fark > 0 ? ' arti' : ''}`;
      fEl.textContent = `Bugüne göre ${fark > 0 ? '+' : '−'}${trSayi(Math.abs(fark))} m² (${fark > 0 ? '+' : '−'}%${Math.abs(yuzde)})`;
      kart.append(fEl);
      if (sn.onceki) {
        const artis = net.toplam - netAlan(sn.onceki[i], secim[kat - 1][i]).toplam;
        const aEl = document.createElement('div'); aEl.className = 'alanFark arti';
        aEl.textContent = `Telafisiz Z+${sn.kat}${sn.kat === 8 ? '’e' : '’ye'} göre +${trSayi(artis)} m²`;
        kart.append(aEl);
      }
    } else if (!baz) {
      const fEl = document.createElement('div'); fEl.className = 'alanFark arti';
      fEl.textContent = d.satilikNot || 'Yeni satılık daire · 6 katta +6 daire (bölüm sayısı 29 → 34, %17 artış)';
      kart.append(fEl);
    }
    return kart;
  });
  const toplamKutu = document.createElement('div'); toplamKutu.className = 'alanToplam';
  const blok = sn.ikiBlok ? 'A Blok ' : '';
  toplamKutu.innerHTML = `<div><span>${blok ? 'A Blok kat' : 'Kat'} toplamı (${sn.daireler.length} daire)</span><strong>${yak}${trSayi(katToplam)} m²</strong></div><div><span>${blok || 'Bina '}(${sn.kat * sn.daireler.length} daire)</span><strong>~${Math.round(binaToplam).toLocaleString('tr-TR')} m²</strong></div>`;
  const icerikNot = document.createElement('p'); icerikNot.className = 'not';
  icerikNot.textContent = 'Dahil: oda, salon, yemek, mutfak, antre, hol, banyo, WC, çalışma, kiler (1994 "Köm" alanı kiler alınmıştır). Hariç: balkonlar, ışıklık, duvarlar, merdiven ve asansör.' + (sn.sabitKapi ? ' Çizimde mavi kalın çizgi pencere, duvardaki yay kapıdır (kahverengi olan daire giriş kapısı).' : '');
  alanPanel.replaceChildren(baslik, ...kartlar, toplamKutu, icerikNot);

  /* üst durum ve açıklamalar */
  const sayim = new Map();
  for (const x of katNetleri) sayim.set(`${x.tur}+1`, (sayim.get(`${x.tur}+1`) ?? 0) + 1);
  const ozetMetin = [...sayim.entries()].map(([t, c]) => `${c} daire ${t}`).join(', ');
  document.getElementById('durum').textContent = sn.ikiBlok
    ? `İki blok (A: Z+6 geniş, B: Z+4) · A Blok ${kat}. kat: ${ozetMetin} · toplam net ~${trSayi(katToplam)} m²`
    : `Zemin + ${sn.kat} (toplam ${sn.kat + 1} kat) · ${kat}. kat: ${ozetMetin} · toplam net ${yak}${trSayi(katToplam)} m²`;
  document.getElementById('senaryoNot').textContent = sn.aciklama;
  for (const b of document.querySelectorAll('#senaryoSec button')) b.setAttribute('aria-pressed', String(b.dataset.senaryo === senaryoKey));
  for (const b of document.querySelectorAll('#katSec button')) b.setAttribute('aria-pressed', String(Number(b.dataset.kat) === kat));
}

function degistir(e) {
  const g = e.target.closest('[data-daire]');
  if (!g) return;
  const i = Number(g.dataset.daire);
  secim[kat - 1][i] = secim[kat - 1][i] === 0 ? 1 : 0;
  ciz();
  svg.querySelector(`[data-daire="${i}"]`).focus({ preventScroll: true });
}
svg.addEventListener('click', degistir);
svg.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); degistir(e); } });

document.getElementById('senaryoSec').addEventListener('click', (e) => {
  const b = e.target.closest('[data-senaryo]');
  if (!b) return;
  senaryoKey = b.dataset.senaryo;
  kat = Math.min(kat, SENARYOLAR[senaryoKey].kat);
  katDugmeleriKur();
  ciz();
});

katDugmeleriKur();
ciz();
