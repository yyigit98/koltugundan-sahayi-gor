import { halka, kapiArmasi, KESIT } from "./halka.ts";
import { ATATURK, HEYKEL, heykelYerleri } from "./peyzaj.ts";
import type { Nokta } from "./tipler.ts";
import { type Ag, Cizici, onalti, R } from "./yapi.ts";

/**
 * Dış cephe, Recep Peker Caddesi'ndeki ek bina, iki Fenerium mağazası ve girişler. Sokak sokak.ts'tedir.
 * Yerler 2020-2024 tarihli sokak ve cephe fotoğraflarına bakılarak yaklaşık çıkarıldı; ölçülmedi.
 */

type Renk = [number, number, number];
export type P2 = [number, number];

export const C = {
  panel: onalti(0xb4b9be), derz: onalti(0x6d7379), koyuPanel: onalti(0x6b7178), silme: onalti(0x4d535a), cam: onalti(0x35597a),
  camKoyu: onalti(0x1d2a38), beyaz: onalti(0xe9ebed), siyah: onalti(0x14161a), lamel: onalti(0x3b3f46), lamelUc: onalti(0x9097a0),
  mavi: onalti(0x1d47a8), cerceve: onalti(0xc9cdd2), saydam: onalti(0x8fb5b0), serit: onalti(0xe8e8e2), bordur: onalti(0xd8bf5a),
  govde: onalti(0x6f6253), koni: onalti(0xe8622a),
};

/** Dışarıdan bakınca `a` solda, `b` sağda kalan düşey yüz: x soldan sağa, `o` dışarı doğru metre. */
export class Yuz {
  boy: number;
  private u: P2;
  private n: P2;
  private c: Cizici;
  private a: Nokta;
  constructor(c: Cizici, a: Nokta, b: Nokta) {
    [this.c, this.a] = [c, a];
    this.boy = Math.hypot(b[0] - a[0], b[2] - a[2]);
    this.u = [(b[0] - a[0]) / this.boy, (b[2] - a[2]) / this.boy];
    this.n = [-this.u[1], this.u[0]];
  }
  p(x: number, y: number, o = 0): Nokta {
    return [this.a[0] + this.u[0] * x + this.n[0] * o, y, this.a[2] + this.u[1] * x + this.n[1] * o];
  }
  levha(x0: number, x1: number, y0: number, y1: number, o: number, r: Renk, golge?: [number, number, number, number]) {
    this.c.dortgen(this.p(x0, y0, o), this.p(x1, y0, o), this.p(x1, y1, o), this.p(x0, y1, o), r, golge);
  }
  yatay(x0: number, x1: number, y: number, o0: number, o1: number, r: Renk) {
    this.c.dortgen(this.p(x0, y, o0), this.p(x1, y, o0), this.p(x1, y, o1), this.p(x0, y, o1), r);
  }
  /** Arkası açık kutu. */
  kutu(x0: number, x1: number, y0: number, y1: number, o0: number, o1: number, r: Renk) {
    this.levha(x0, x1, y0, y1, o1, r);
    this.yatay(x0, x1, y0, o0, o1, r);
    this.yatay(x0, x1, y1, o0, o1, r);
    for (const x of [x0, x1]) this.c.dortgen(this.p(x, y0, o0), this.p(x, y0, o1), this.p(x, y1, o1), this.p(x, y1, o0), r);
  }
  cubuk(x0: number, y0: number, o0: number, x1: number, y1: number, o1: number, k: number, r: Renk) {
    this.c.cubuk(this.p(x0, y0, o0), this.p(x1, y1, o1), k, r);
  }
  /** Metal kaplama: aralarında koyu derz kalan, tonu hafifçe değişen levhalar. */
  kaplama(x0: number, x1: number, y0: number, y1: number, o: number, r: Renk = C.panel, en = 2.4, yuk = 2.2) {
    this.levha(x0, x1, y0, y1, o - 0.03, C.derz);
    const [nx, ny] = [Math.max(1, Math.round((x1 - x0) / en)), Math.max(1, Math.round((y1 - y0) / yuk))];
    const [w, h] = [(x1 - x0) / nx, (y1 - y0) / ny];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const t = 0.95 + (((i * 7 + j * 13 + Math.round(x0)) % 5) + 5) % 5 * 0.022;
      this.levha(x0 + i * w + 0.03, x0 + (i + 1) * w - 0.03, y0 + j * h + 0.03, y0 + (j + 1) * h - 0.03, o, r, [t, t, t, t]);
    }
  }
  /** Çerçeveli cam şeridi. */
  camSeridi(x0: number, x1: number, y0: number, y1: number, o: number, en = 1.6, r: Renk = C.cam, satir = 1) {
    this.levha(x0, x1, y0, y1, o, r, [0.75, 0.75, 1.25, 1.25]);
    const n = Math.max(1, Math.round((x1 - x0) / en));
    for (let i = 0; i <= n; i++) this.levha(x0 + ((x1 - x0) * i) / n - 0.05, x0 + ((x1 - x0) * i) / n + 0.05, y0, y1, o + 0.04, C.cerceve);
    for (let j = 0; j <= satir; j++) this.levha(x0, x1, y0 + ((y1 - y0) * j) / satir - 0.05, y0 + ((y1 - y0) * j) / satir + 0.05, o + 0.05, C.cerceve);
  }
  /** Yatay veya düşey ızgara. */
  menfez(x0: number, x1: number, y0: number, y1: number, o: number, dusey = false) {
    this.levha(x0, x1, y0, y1, o - 0.12, C.siyah);
    const n = Math.round((dusey ? x1 - x0 : y1 - y0) / 0.42);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.3) / n;
      const [xa, ya] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
      if (dusey) this.levha(xa, xa + 0.17, y0, y1, o, C.lamelUc);
      else this.levha(x0, x1, ya, ya + 0.2, o, C.koyuPanel);
    }
  }
  /** Yüze dik duran, `kalin` metrelik dörtgen levha; `kose`: dört [dışarı, yükseklik]. */
  kama(x: number, kalin: number, kose: P2[]) {
    for (const s of [-1, 1]) { const [a, b, d, e] = kose.map(([o, y]) => this.p(x + s * kalin, y, o)); this.c.dortgen(a, b, d, e, R.kule); }
    const [on0, on1] = [kose[1], kose[2]];
    this.c.dortgen(this.p(x - kalin, on0[1], on0[0]), this.p(x + kalin, on0[1], on0[0]), this.p(x + kalin, on1[1], on1[0]), this.p(x - kalin, on1[1], on1[0]), R.kule);
  }
  sutun(x: number, o: number, y0: number, y1: number, r: number, renk: Renk) {
    const k = (i: number, y: number) => this.p(x + r * Math.cos((i * Math.PI) / 6), y, o + r * Math.sin((i * Math.PI) / 6));
    for (let i = 0; i < 12; i++) this.c.dortgen(k(i, y0), k(i + 1, y0), k(i + 1, y1), k(i, y1), renk);
  }
  /** Uçları farklı uzunlukta öne çıkan saçak dilimi. */
  sacak(x0: number, x1: number, y: number, o0: number, o1: number, r: Renk) {
    this.c.dortgen(this.p(x0, y, 0.1), this.p(x1, y, 0.1), this.p(x1, y, o1), this.p(x0, y, o0), r);
    this.c.cubuk(this.p(x0, y, o0), this.p(x1, y, o1), 0.09, C.cerceve);
  }
  parmaklik(x0: number, x1: number, y: number, o: number, r: Renk, boy = 1.1, aralik = 0.3) {
    for (const h of [0.12, boy]) this.cubuk(x0, y + h, o, x1, y + h, o, 0.06, r);
    const n = Math.max(1, Math.round((x1 - x0) / aralik));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      this.levha(x - 0.02, x + 0.02, y, y + boy, o, r);
    }
  }
}

/**
 * Üst tribünün altı: basamaklı beton tavan, payandalar ve en üstteki kiriş. Girinti `dip` kadar içeri girer ve
 * orada `tepe` kotundadır; ikisi de koltukların altında kalmalıdır.
 */
function payandalar(f: Yuz, x0: number, x1: number, dip = -6.2, tepe = 26.2) {
  const taban = 17.3;
  f.levha(x0, x1, taban, tepe, dip, R.betonUst, [0.55, 0.55, 0.8, 0.8]);
  f.yatay(x0, x1, taban, dip, 0, R.beton);
  const N = 7;
  for (let i = 0; i < N; i++) {
    const [o0, o1] = [dip + ((0 - dip) * i) / N, dip + ((0 - dip) * (i + 1)) / N];
    const [y0, y1] = [tepe + ((29.6 - tepe) * i) / N, tepe + ((29.6 - tepe) * (i + 1)) / N];
    f.yatay(x0, x1, y0, o0, o1, R.beton);
    f.levha(x0, x1, y0, y1, o1, R.betonUst);
  }
  f.levha(x0, x1, 29.4, 32.6, 0.15, R.kule);
  f.yatay(x0, x1, 29.4, -0.9, 0.15, R.beton);
  f.yatay(x0, x1, 32.6, -1.4, 0.15, R.kule);
  f.levha(x0, x1, 30.9, 31, 0.17, R.beton);
  const n = Math.max(1, Math.round((x1 - x0) / 8.8));
  for (let i = 0; i <= n; i++) {
    const x = Math.min(x1 - 0.4, Math.max(x0 + 0.4, x0 + ((x1 - x0) * i) / n));
    f.kama(x, 0.35, [[dip, taban], [Math.max(-2.4, dip * 0.4), taban], [-0.1, 29.4], [dip, tepe]]);
  }
  f.cubuk(x0, 33.6, 0, x1, 33.6, 0, 0.09, C.koyuPanel);
  for (let x = x0; x <= x1; x += 2.2) f.cubuk(x, 32.6, 0, x, 33.6, 0, 0.06, C.koyuPanel);
}

/** Cepheyi dolaşan gri kuşak ve üstündeki ışık kolları. Gerçeğindeki sponsor yazıları çizilmez. */
function kusak(f: Yuz, x0: number, x1: number) {
  f.kutu(x0, x1, 15, 17.3, 0, 1.1, C.koyuPanel);
  for (const y of [15.05, 17.1]) f.levha(x0, x1, y, y + 0.16, 1.13, C.cerceve);
  for (let x = x0 + 2; x < x1; x += 4.4) f.cubuk(x, 17.3, 1, x - 0.5, 18.1, 2.1, 0.07, C.siyah);
}

/** Dört kat metal kaplama: iki pencere sırası ve küçük mazgallar. */
function panelliKat(f: Yuz, x0: number, x1: number, taban: number) {
  f.kaplama(x0, x1, taban, 15, 0);
  for (let x = x0 + 2; x + 8 < x1; x += 11.5) for (const [y0, y1] of [[8.6, 10.2], [12.9, 14.5]]) if (y0 > taban) f.camSeridi(x, x + 8, y0, y1, 0.06, 1.35);
}

function maratonCephesi(c: Cizici, f: Yuz) {
  // Yüz x = -71,6'dan başlar; aşağıdaki sayılar saha eksenindeki x'tir.
  const X = (x: number) => x + f.boy / 2;
  payandalar(f, 0, f.boy);
  kusak(f, 0, f.boy);

  // Güney yarı: taş duvarın üstünde teras, arkasında gölgeli geçit.
  const [g0, g1] = [0, X(-24.5)];
  f.kutu(g0, g1, 0, 3.6, 0, 2.6, R.kule);
  for (let x = 3; x + 7 < g1; x += 9.5) f.levha(x, x + 6.5, 1.9, 2.5, 2.63, C.siyah);
  f.parmaklik(g0, g1, 3.6, 2.5, C.lamelUc, 1.05, 0.6);
  f.levha(g0, g1, 3.6, 6.2, -1.5, R.betonUst, [0.6, 0.6, 0.45, 0.45]);
  f.yatay(g0, g1, 6.2, -1.5, 0, R.beton);
  for (let x = 4; x < g1; x += 8.8) f.kutu(x, x + 0.9, 3.6, 6.2, -1.5, 0, R.kule);
  panelliKat(f, g0, g1, 6.2);

  // Taş kaplı iki merdiven kulesi ve yanlarındaki menfezler.
  for (const [k0, k1, m0, m1] of [[-20.5, -12, -24.5, -20.5], [31.5, 40, 40, 44]]) {
    f.kutu(X(k0), X(k1), 0, 15, 0, 1.6, R.kule);
    for (let y = 1.2; y < 15; y += 1.2) f.levha(X(k0), X(k1), y, y + 0.03, 1.62, C.derz);
    for (let x = k0 + 1.4; x < k1; x += 1.4) f.levha(X(x), X(x) + 0.03, 0, 15, 1.62, C.derz);
    f.menfez(X(m0), X(m1), 0, 15, 0.5);
    f.kutu(X(k0) + 0.4, X(k1) - 0.4, 0, 0.9, 1.6, 3, R.kule);
    f.kutu(X(k0) + 0.5, X(k1) - 0.5, 0.9, 1.4, 1.7, 2.9, onalti(0x3f5a35));
  }

  // Orta giriş: dışa kavisli cam cephe, altında sütunlar ve kapılar.
  const [o0, o1] = [-12, 31.5];
  const kavis = (x: number) => 4.2 * (1 - ((x - (o0 + o1) / 2) / ((o1 - o0) / 2)) ** 2);
  const N = 20;
  for (let i = 0; i < N; i++) {
    const [a, b] = [o0 + ((o1 - o0) * i) / N, o0 + ((o1 - o0) * (i + 1)) / N];
    const g = new Yuz(c, f.p(X(a), 0, kavis(a)), f.p(X(b), 0, kavis(b)));
    g.kaplama(0, g.boy, 4, 5.8, 0, C.beyaz, 2.2, 1.8);
    g.camSeridi(0, g.boy, 5.8, 12.4, -0.05, 2.2, C.cam, 5);
    g.kaplama(0, g.boy, 12.4, 14.4, 0, C.beyaz, 2.2, 2);
    for (const y of [4, 14.4]) c.dortgen(f.p(X(a), y, -3), f.p(X(b), y, -3), f.p(X(b), y, kavis(b)), f.p(X(a), y, kavis(a)), C.beyaz);
  }
  f.levha(X(o0), X(o1), 0, 4, -2.2, R.kule, [0.7, 0.7, 0.55, 0.55]);
  f.levha(X(o0), X(o1), 14.4, 15, -2, C.siyah);
  for (let i = 0; i < 5; i++) {
    const x = o0 + 1.8 + ((o1 - o0 - 3.6) * i) / 4;
    f.sutun(X(x), Math.max(0.2, kavis(x) - 1), 0, 4, 0.55, C.beyaz);
  }
  // 29, 30 ve 31 numaralı kapılar; yazıları cepheYazilari'ndadır.
  for (const [a, b] of KAPILAR) kapi(f, X(a), X(b), 2.9, -2.1);
  f.camSeridi(X(7.6), X(12.8), 0.9, 3, -2.1, 1.3, C.camKoyu, 4);
  // Fenerium Maraton: dalgalı siyah lameller, altında vitrin.
  const [m0, m1] = [X(44), X(69)];
  f.levha(m0, f.boy, 0, 15, 0, C.siyah);
  f.kaplama(m1, f.boy, 0, 15, 0.1);
  for (const x of [m0, m1]) f.kutu(x - 0.12, x + 0.12, 0, 15, 0, 1.2, C.siyah);
  const [L, K] = [72, 12];
  const [mx, my] = [(m0 + m1) / 2 - 1.5, 9.4];
  for (let i = 0; i < L; i++) {
    const x = m0 + 0.35 + ((m1 - m0 - 0.7) * i) / (L - 1);
    // Çizgiler ortadaki göbeğin çevresinden dolanır.
    const nokta = (j: number): P2 => {
      const y = 3.1 + (11.7 * j) / K;
      const [dx, dy] = [x - mx, y - my];
      const it = 2.3 * Math.exp(-(dx * dx) / 22 - (dy * dy) / 9) * Math.tanh(dx * 1.6);
      return [Math.min(m1 - 0.2, Math.max(m0 + 0.2, x + it + 0.16 * Math.sin(y * 0.9 + x * 0.35))), y];
    };
    for (let j = 0; j < K; j++) {
      const [[xa, ya], [xb, yb]] = [nokta(j), nokta(j + 1)];
      c.dortgen(f.p(xa - 0.045, ya, 1.15), f.p(xa + 0.045, ya, 1.15), f.p(xb + 0.045, yb, 1.15), f.p(xb - 0.045, yb, 1.15), C.lamelUc);
      c.dortgen(f.p(xa + 0.045, ya, 0.5), f.p(xa + 0.045, ya, 1.15), f.p(xb + 0.045, yb, 1.15), f.p(xb + 0.045, yb, 0.5), C.lamel);
    }
  }
  f.yatay(m0, m1, 3.05, 0, 1.2, C.siyah);
  f.kutu(m0, m1, 0, 0.12, 0, 0.5, R.kule);
  kapi(f, X(55.2), X(58.4), 2.8, 0.2);
}
const KAPILAR: P2[] = [[1.4, 5.8], [14.4, 17.6], [18, 20.4]];

/** Cam kanatlı kapı: koyu iç mekân, ince çerçeve, tutamaklar. */
function kapi(f: Yuz, x0: number, x1: number, boy: number, o: number) {
  f.levha(x0, x1, 0.02, boy, o + 0.02, C.camKoyu, [1.6, 1.6, 0.9, 0.9]);
  const n = Math.max(2, Math.round((x1 - x0) / 1.05));
  for (let i = 0; i <= n; i++) f.kutu(x0 + ((x1 - x0) * i) / n - 0.04, x0 + ((x1 - x0) * i) / n + 0.04, 0, boy, o, o + 0.1, C.cerceve);
  f.kutu(x0, x1, boy - 0.08, boy + 0.06, o, o + 0.12, C.cerceve);
  for (let i = 0; i < n; i++) f.cubuk(x0 + ((x1 - x0) * (i + (i % 2 ? 0.14 : 0.86))) / n, 0.9, o + 0.14, x0 + ((x1 - x0) * (i + (i % 2 ? 0.14 : 0.86))) / n, 1.5, o + 0.14, 0.05, C.beyaz);
}

/** Fenerium tribününün ek binanın üstünde kalan yüzü: cam kuşaklar, geçit ve beyaz merdiven kulesi. */
function feneriumCephesi(f: Yuz) {
  const X = (x: number) => f.boy / 2 - x;
  f.kaplama(0, f.boy, 0, 11, 0, C.panel, 3.4, 3.6);
  // Kuzey ucu Maraton'daki gibi payandalıdır.
  payandalar(f, 0, X(34));
  f.kaplama(0, X(34), 11, 17.3, 0);
  const [a, b] = [X(34), X(-22)];
  f.camSeridi(a, b, 11, 14, 0.1, 2.2);
  f.kaplama(a, b, 14, 15.2, 0.3, C.beyaz, 3, 1.2);
  f.levha(a, b, 15.2, 18.6, -3, R.betonUst, [0.6, 0.6, 0.45, 0.45]);
  for (const y of [15.2, 18.6]) f.yatay(a, b, y, -3, 0.3, R.beton);
  for (let x = a + 4; x < b; x += 8) f.sutun(x, -0.6, 15.2, 18.6, 0.45, C.beyaz);
  f.kaplama(a, b, 18.6, 20, 0.3, C.beyaz, 3, 1.4);
  f.camSeridi(a, b, 20, 23.4, 0.1, 2.2);
  f.kaplama(a, b, 23.4, 32.6, 0.3, C.panel, 3, 2.3);
  f.yatay(a, f.boy, 32.6, -1.4, 1.4, C.panel);
  const [k0, k1] = [X(-22), X(-34)];
  f.kutu(k0, k1, 0, 32.6, 0, 1.4, C.derz);
  f.kaplama(k0, k1, 10, 26, 1.44, C.beyaz);
  f.menfez(k0 + 0.3, k1 - 0.3, 26, 31.5, 1.7);
  f.menfez(k1, X(-38), 11, 27, 0.7);
  const s0 = X(-38);
  f.kaplama(s0, f.boy, 11, 32.6, 0.1, C.beyaz);
  for (const y of [13, 17.4, 21.8]) for (let x = s0 + 2; x + 10 < f.boy; x += 13) f.camSeridi(x, x + 10, y, y + 1.9, 0.16, 1.45);
}

/** Stadyum adının yazdığı levhalar: [en, [alt, üst]], metre. Oranları CEPHE_ATLAS'taki parçalarla aynıdır. */
const KULE_TABELA: [number, [number, number]] = [19.4, [21.8, 30.95]];
const KALE_TABELA: [number, [number, number]] = [53, [26.1, 31.59]];
const ANTRASIT = onalti(0x565a5f);
/** Yüzden öne çıkan levhanın gövdesi; yazısı cepheYazilari'ndadır. */
function levhaGovdesi(f: Yuz, [en, [y0, y1]]: [number, [number, number]], o0: number, o1: number) {
  const o = f.boy / 2;
  f.kutu(o - en / 2 - 0.15, o + en / 2 + 0.15, y0 - 0.15, y1 + 0.15, o0, o1, ANTRASIT);
}

/** Kale arkası: üstte beyaz pano kuşağı, altında lacivert cam, zeminde kapılar ve dış merdivenler. */
function kaleCephesi(f: Yuz) {
  const L = f.boy;
  f.levha(0, L, 25.4, 32.6, -0.4, C.siyah);
  f.yatay(0, L, 32.6, -1.4, 0.2, R.kule);
  const n = Math.round(L / 4.6);
  for (let i = 0; i < n; i++) f.kutu((i * L) / n + 0.12, ((i + 1) * L) / n - 0.12, 25.8, 32, -0.3, 0.3, C.beyaz);
  levhaGovdesi(f, KALE_TABELA, 0.3, 1);
  f.kutu(0, L, 23, 25.4, 0, 0.9, C.koyuPanel);
  f.levha(0, L, 14.5, 23, 0, onalti(0x14306b), [0.8, 0.8, 1.15, 1.15]);
  for (let x = 0; x <= L; x += 3) f.levha(x - 0.04, x + 0.04, 14.5, 23, 0.04, C.silme);
  for (const y of [14.5, 17.3, 20.1, 23]) f.levha(0, L, y - 0.05, y + 0.05, 0.05, C.silme);
  f.kaplama(0, L, 10.6, 14.5, 0.1);
  f.levha(0, L, 0, 10.6, -0.1, R.kule);
  f.levha(0, L, 7, 7.3, 0.02, C.silme);
  const adet = 5;
  for (let i = 0; i < adet; i++) {
    const x = ((i + 0.5) * L) / adet;
    f.levha(x - 2.4, x + 2.4, 0, 3.4, -0.05, C.siyah);
    f.kutu(x - 2.9, x + 2.9, 3.4, 4.2, -0.1, 1.4, C.koyuPanel);
    for (let k = 0; k < 6; k++) f.levha(x - 2.4 + k * 0.96 - 0.03, x - 2.4 + k * 0.96 + 0.03, 0, 3.4, 0, C.lamelUc);
    if (i === adet - 1) continue;
    // İki kapı arasındaki çelik merdiven.
    const [s0, s1, k1] = [x + 4, ((i + 1.5) * L) / adet - 4, 7.3];
    const B = 14;
    for (let k = 0; k < B; k++) {
      const [u0, u1] = [s0 + ((s1 - s0) * k) / B, s0 + ((s1 - s0) * (k + 1)) / B];
      f.kutu(u0, u1, (k1 * (k + 0.6)) / B, (k1 * (k + 1)) / B, 0.2, 2.2, C.lamelUc);
    }
    for (const o of [0.2, 2.2]) f.cubuk(s0, 1.3, o, s1, k1 + 1.1, o, 0.08, C.koyuPanel);
    f.kutu(s1, s1 + 2.4, k1 - 0.25, k1, 0, 2.2, C.lamelUc);
    f.levha(s1 + 0.3, s1 + 2, k1, k1 + 2.4, 0.02, C.siyah);
  }
}

/** Köşe: tribün uçlarına bitişik koyu karolu kule, öteki parçada kaplama. */
function koseCephesi(f: Yuz, kule: boolean) {
  if (!kule) {
    // Kale arkasının üst katı alçaktır: girinti son sıranın gerisinde biter.
    payandalar(f, 0, f.boy, -1.25, 28.8);
    f.kutu(0, f.boy, 15, 17.3, 0, 1.1, C.koyuPanel);
    f.kaplama(0, f.boy, 5, 15, 0);
    f.camSeridi(1.5, f.boy - 1.5, 8.6, 10.2, 0.06, 1.35);
    f.levha(0, f.boy, 0, 5, 0, R.kule);
    f.menfez(2, f.boy - 2, 1.2, 3.8, 0.2, true);
    return;
  }
  f.levha(0, f.boy, 0, 32.6, 0.9, R.tas);
  f.yatay(0, f.boy, 32.6, -1.4, 0.9, R.tas);
  for (const x of [0, f.boy]) f.kutu(x - 0.01, x + 0.01, 0, 32.6, -1, 0.9, R.tas);
  levhaGovdesi(f, KULE_TABELA, 0.9, 1.7);
  for (let y = 1.4; y < 32; y += 1.4) f.levha(0, f.boy, y, y + 0.035, 0.92, C.silme);
  for (let x = 1.4; x < f.boy; x += 1.4) f.levha(x, x + 0.035, 0, 32.6, 0.92, C.silme);
}

/** Migros'un solunda öne çıkan kule: caddeye uzaklığı `o`, dikey "FENERBAHÇE" yazısının başladığı yer `x`. */
const KULE = { en: 8.2, x: 6.3, o: 3.5, boy: 14.4 };
function migrosYani(f: Yuz) {
  const { en, x, o, boy } = KULE;
  f.kutu(0, en, 0, boy, 0, o, C.koyuPanel);
  f.kaplama(0, en, 3.4, boy, o + 0.05, C.koyuPanel, 2, 1.8);
  f.levha(0.5, x - 0.4, 6.2, boy - 0.5, o + 0.12, onalti(0x14234f));
  f.levha(0.5, x - 0.4, 0, 3, o + 0.08, C.camKoyu, [1.4, 1.4, 0.9, 0.9]);
  for (let k = 0.5; k < x - 0.4; k += 1.3) f.levha(k, k + 0.07, 0, 3, o + 0.12, C.cerceve);
  f.kutu(0.3, x - 0.3, 3, 4.3, o, o + 0.3, C.beyaz);
  f.kaplama(x, x + 1.7, 0, boy, o + 0.3, C.panel, 1.7, 1.6);
  for (const k of [x, x + 1.7]) f.kutu(k - 0.01, k + 0.01, 0, boy, o, o + 0.3, C.panel);
  // Migros'un vitrini: turuncu alınlık ve cam kapılar.
  f.kutu(en, f.boy, 3, 3.3, 0, 1.1, onalti(0xe8722a));
  for (const a of [10, 19]) kapi(f, a, a + 3, 2.6, 0.06);
}

/** Recep Peker Caddesi ile Şefikbey Sokak arasındaki alçak ek bina; OpenStreetMap'teki taban. */
export const EK: P2[] = [[94.7, -67.3], [113.6, -86.6], [126.4, -98.7], [126.3, -103.2], [108.8, -113.4], [82.5, -128.7], [47.2, -144.4], [32.8, -118.7], [16.4, -111.1], [-28.5, -88.6], [-66, -81]];
const EK_UST = 10.7;
export const nk = ([x, z]: P2, y = 0): Nokta => [x, y, z];

function ekBina(c: Cizici) {
  EK.slice(1).forEach((b, i) => {
    const f = new Yuz(c, nk(EK[i]), nk(b));
    const L = f.boy;
    const cadde = i === 8;
    f.kaplama(0, L, 9.7, EK_UST, 0.5, C.beyaz, 2.6, 1);
    f.yatay(0, L, 9.7, 0, 0.5, C.koyuPanel);
    f.kutu(0, L, 9.1, 9.7, 0, 0.8, C.koyuPanel);
    f.kaplama(0, L, 6.2, 9.1, 0.1, C.beyaz, 1.5, 2.9);
    for (let x = 6; x + 1.2 < L; x += 9.5) f.menfez(x, x + 1.2, 6.3, 9, 0.35);
    f.kutu(0, L, 5.6, 6.2, 0, 0.8, C.koyuPanel);
    f.levha(0, L, 4.7, 5.6, 0, C.koyuPanel);
    for (let x = 1; x + 2 < L; x += 3.2) f.menfez(x, x + 2, 4.75, 5.5, 0.2);
    if (cadde) return caddeKati(f);
    if (i === 6) migrosYani(f);
    f.kaplama(0, L, 3.3, 4.7, 0.1, C.panel, 2.4, 1.4);
    f.levha(0, L, 0, 3.3, 0, C.camKoyu, [1.3, 1.3, 0.9, 0.9]);
    for (let x = 0; x < L; x += 5.6) f.kutu(x, Math.min(L, x + 0.7), 0, 3.3, 0, 0.2, C.panel);
    for (let x = 2.4; x < L; x += 1.4) f.levha(x, x + 0.06, 0, 3.3, 0.04, C.cerceve);
  });
  // Çatı: [i, j, k] üçgenleri tabanın köşe sırasıdır; son köşe stadyumun ön hattında kalır.
  const T: P2[] = [...EK, [54.5, -81]];
  for (const [i, j, k] of [[9, 10, 11], [8, 9, 11], [7, 8, 11], [6, 7, 11], [5, 6, 11], [5, 11, 0], [4, 5, 0], [4, 0, 1], [3, 4, 1], [2, 3, 1]]) {
    c.dortgen(nk(T[i], EK_UST), nk(T[j], EK_UST), nk(T[k], EK_UST), nk(T[k], EK_UST), R.duvar);
  }
  // Çatıdaki havalandırma kutuları.
  for (const [x, z, a] of [[4, -96, 4], [22, -101, 3], [40, -108, 5], [58, -116, 3], [76, -100, 5], [92, -92, 3], [60, -94, 4]]) new Yuz(c, [x + a, 0, z], [x, 0, z]).kutu(0, a, EK_UST, EK_UST + 1.7, -3, 0, C.panel);
}

/** Ek binanın cadde yüzü, soldan sağa: otopark kapısı, kulüp girişi, Fenerium, komşu mağaza. */
export const CADDE = { garaj: [5.6, 11.8], kulup: [12.4, 24.4], fenerium: [24.8, 43.6] } as const;

function caddeKati(f: Yuz) {
  const { garaj, kulup, fenerium } = CADDE;
  f.kaplama(0, fenerium[0], 3.3, 4.7, 0.1, C.panel, 2.4, 1.4);
  f.levha(0, garaj[0], 0, 3.3, 0, C.camKoyu, [1.3, 1.3, 0.9, 0.9]);
  for (const x of [0, 1.8, 3.6]) f.levha(x, x + 0.08, 0, 3.3, 0.04, C.cerceve);
  const kepenk = (x0: number, x1: number) => {
    f.levha(x0, x1, 0, 3.3, 0, C.panel);
    for (let y = 0.2; y < 3.3; y += 0.22) f.levha(x0, x1, y, y + 0.04, 0.02, C.derz);
  };
  kepenk(...(garaj as unknown as P2));
  f.kutu(garaj[1], kulup[0] + 0.3, 0, 3.3, 0, 0.15, C.panel);

  // Kulüp girişi: iki geniş kapı, üstünde kafes kirişli cam saçak.
  const orta = (kulup[0] + kulup[1]) / 2 + 0.4;
  kapi(f, kulup[0] + 0.3, orta - 0.3, 3.15, 0);
  kapi(f, orta + 0.3, kulup[1] - 0.2, 3.15, 0);
  f.kutu(orta - 0.3, orta + 0.3, 0, 3.3, 0, 0.2, C.beyaz);
  const S = 8;
  const uc = (t: number) => 2.2 + 2.3 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
  for (let i = 0; i < S; i++) {
    const [x0, x1] = [i, i + 1].map((k) => kulup[0] - 1.6 + ((kulup[1] - kulup[0] + 2.8) * k) / S);
    f.sacak(x0, x1, 6.05, uc(i / S), uc((i + 1) / S), C.saydam);
    f.cubuk(x0, 5.95, 0.2, x0, 6, uc(i / S), 0.1, C.cerceve);
    f.cubuk(x0, 5.5, 0.6, x0, 5.95, uc(i / S) - 0.4, 0.07, C.cerceve);
    for (let k = 1; k < 4; k++) f.cubuk(x0, 5.5 + 0.12 * k, 0.6 + k * 0.7, x0, 5.95, 0.9 + k * 0.7, 0.05, C.cerceve);
    f.cubuk(x0, 8.9, 0.2, x0, 6.05, uc(i / S) - 0.6, 0.04, C.cerceve);
  }
  // Fenerium: beyaz çerçeve, alınlık, vitrinler; görselleri cepheYazilari'ndadır.
  const [m0, m1] = fenerium;
  f.kaplama(m0, m1, 3.05, 4.7, 0.25, C.beyaz, 4.7, 1.7);
  f.levha(m0, m1, 0, 3.05, 0, C.camKoyu, [1.8, 1.8, 1.1, 1.1]);
  for (const x of [m0, ...VITRIN.flatMap(([a, b]) => [a - 0.35, b + 0.05]), m1 - 0.35]) f.kutu(x, x + 0.3, 0, 3.05, 0, 0.27, C.beyaz);
  for (const [a, b] of MAGAZA_KAPI) kapi(f, a, b, 2.45, 0.03);
  f.kutu(m0 - 0.4, m1 + 0.4, 4.7, 4.86, 0, 2.1, C.cerceve);
  for (let x = m0; x <= m1; x += 3.1) f.cubuk(x, 5.6, 0.1, x, 4.85, 1.9, 0.05, C.cerceve);

  f.kaplama(m1, f.boy, 3.3, 4.7, 0.1, C.beyaz, 2.4, 1.4);
  f.levha(m1, f.boy, 0, 3.3, 0, C.camKoyu, [1.3, 1.3, 0.9, 0.9]);
  for (let x = m1; x < f.boy; x += 1.6) f.levha(x, x + 0.08, 0, 3.3, 0.04, C.cerceve);
}
/** Mağazanın vitrin ve kapı aralıkları, cadde yüzünün solundan metre. */
const VITRIN: P2[] = [[25.3, 30.2], [33.6, 37.6], [41.2, 43.2]];
const MAGAZA_KAPI: P2[] = [[30.6, 33.2], [38, 40.8]];

/** Halkanın `kenar` parçası, dışarıdan bakınca soldan sağa. */
export function kenarYuzu(c: Cizici, kenar: number): Yuz {
  const h = halka(KESIT.cephe.d, 0);
  return new Yuz(c, h[(kenar + 1) % 12], h[kenar]);
}

export function cepheAgi(): Ag {
  const c = new Cizici();
  for (let k = 0; k < 12; k++) {
    const f = kenarYuzu(c, k);
    if (k === 0) maratonCephesi(c, f);
    else if (k === 6) feneriumCephesi(f);
    else if (k % 3 === 0) kaleCephesi(f);
    else koseCephesi(f, [1, 5, 7, 11].includes(k));
  }
  ekBina(c);
  return c.bitir();
}

/** Atlastaki parçalar: x, y, en, boy (piksel). Görseli scripts/led-uret.mjs üretir. */
export const CEPHE_ATLAS = {
  boyut: [2048, 1536],
  fenerium: [0, 0, 1024, 150], feneriumMavi: [1024, 0, 1024, 150],
  stadKoyu: [0, 156, 1024, 90],
  giris: [0, 252, 256, 76], cikis: [256, 252, 256, 76], k29: [512, 252, 256, 76], k30: [768, 252, 256, 76], k31: [1024, 252, 256, 76],
  alex: [1280, 252, 256, 76], lefter: [1536, 252, 256, 76], can: [1792, 252, 256, 76],
  dikey: [1024, 156, 1020, 90], migros: [1572, 1000, 470, 90], eda: [1572, 1100, 256, 76], ataturk: [1572, 1190, 470, 76],
  vitrin: [0, 340, 1024, 440], afis: [1030, 340, 1012, 440], kale: [0, 782, 2048, 212],
  tabela: [0, 1000, 1060, 500], amblem: [1066, 1000, 500, 500],
} as const;
type Parca = Exclude<keyof typeof CEPHE_ATLAS, "boyut">;

/** Tabelalar, vitrinler ve afişler; hepsi tek görseldedir. */
export function cepheYazilari() {
  const konum: number[] = [], uv: number[] = [];
  const [G, Y] = CEPHE_ATLAS.boyut;
  /** `kesit`: parçanın kullanılacak yatay aralığı. */
  const as = (f: Yuz, ad: Parca, x0: number, x1: number, y0: number, y1: number, o: number, kesit: P2 = [0, 1]) => {
    const [px, py, pg, pb] = CEPHE_ATLAS[ad];
    const [a, b, d, e] = [f.p(x0, y0, o), f.p(x1, y0, o), f.p(x1, y1, o), f.p(x0, y1, o)];
    konum.push(...a, ...b, ...d, ...a, ...d, ...e);
    const [u0, u1, v0, v1] = [(px + 1 + (pg - 2) * kesit[0]) / G, (px + 1 + (pg - 2) * kesit[1]) / G, 1 - (py + pb - 1) / Y, 1 - (py + 1) / Y];
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  };
  const bos = new Cizici();
  const cadde = new Yuz(bos, nk(EK[8]), nk(EK[9]));
  as(cadde, "fenerium", 29.8, 39, 3.2, 4.55, 0.32);
  as(cadde, "stadKoyu", 13, 24, 3.5, 4.47, 0.16);
  as(cadde, "giris", 30.9, 32.9, 2.48, 3.02, 0.3);
  as(cadde, "cikis", 38.4, 40.4, 2.48, 3.02, 0.3);
  VITRIN.forEach(([a, b], i) => as(cadde, "vitrin", a + 0.05, b, 0.35, 2.95, 0.06, [[0, 0.72], [0.28, 0.87], [0, 0.3]][i] as P2));

  const m = kenarYuzu(bos, 0);
  const X = (x: number) => x + m.boy / 2;
  as(m, "feneriumMavi", X(47.5), X(63.5), 2.95, 5.3, 1.4);
  for (const [a, b, k] of [[44.4, 49.6, [0, 0.76]], [50, 54.8, [0.24, 0.95]], [58.8, 63.4, [0, 0.68]], [63.8, 68.6, [0.3, 1]]] as [number, number, P2][]) as(m, "vitrin", X(a), X(b), 0.3, 2.95, 0.12, k);
  KAPILAR.forEach(([a, b], i) => as(m, (["k29", "k30", "k31"] as const)[i], X((a + b) / 2 - 0.95), X((a + b) / 2 + 0.95), 3.1, 3.66, -2.02));
  as(m, "afis", X(34), X(38), 5, 13, 1.68, [0.02, 0.24]);

  for (const k of [3, 9]) { const f = kenarYuzu(bos, k); const o = f.boy / 2; as(f, "kale", o - KALE_TABELA[0] / 2, o + KALE_TABELA[0] / 2, ...KALE_TABELA[1], 1.02); }
  for (const k of [1, 5, 7, 11]) {
    const f = kenarYuzu(bos, k);
    const o = f.boy / 2;
    as(f, "tabela", o - KULE_TABELA[0] / 2, o + KULE_TABELA[0] / 2, ...KULE_TABELA[1], 1.72);
    as(f, "amblem", o - 5.4, o + 5.4, 10.75, 21.55, 0.98);
    // Küçüğü tabelanın tepesinde, üst kenarı aşarak durur.
    as(f, "amblem", o - 1.9, o + 1.9, 30.3, 34.1, 1.8);
  }
  // İçeride, Maraton Alt E'deki kapının üstünde; cephe her zaman çizildiği için ayrı görsel gerekmez.
  const [ax, ay, az] = kapiArmasi();
  as(new Yuz(bos, [ax + 0.8, 0, az], [ax - 0.8, 0, az]), "amblem", 0, 1.6, ay - 0.8, ay + 0.8, 0);
  // Heykel kaidelerindeki adlar.
  const ad = ([x, z]: readonly number[], [fx, fz]: readonly number[], o: number, parca: Parca, en: number, y: number) =>
    as(new Yuz(bos, [x + fx * o - fz, 0, z + fz * o + fx], [x + fx * o + fz, 0, z + fz * o - fx]), parca, 1 - en / 2, 1 + en / 2, y, y + (en * CEPHE_ATLAS[parca][3]) / CEPHE_ATLAS[parca][2], 0);
  heykelYerleri().slice(0, 4).forEach((yer, i) => ad(yer, HEYKEL.one, 0.94, (["eda", "alex", "lefter", "can"] as const)[i], 1.1, 1.65));
  ad(ATATURK.yer, ATATURK.one, 0.86, "ataturk", 1.4, 1.3);
  // Migros ve yanındaki kulenin yazıları.
  const y = new Yuz(bos, nk(EK[6]), nk(EK[7]));
  as(y, "migros", 17, 26, 3.35, 3.35 + (9 * 90) / 470, 0.5);
  for (let i = 0; i < 10; i++) as(y, "dikey", KULE.x + 0.35, KULE.x + 1.35, 12.7 - i, 13.6 - i, KULE.o + 0.36, [i / 10, (i + 1) / 10]);
  return { konum, uv };
}
