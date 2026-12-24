import type { Nokta } from "./tipler.ts";

export type DisNokta = { id: string; ad: string; yer: string; goz: Nokta; bak: Nokta };

/** Sokaktan 360 derece bakılan yerler. */
export const DIS_NOKTALAR: DisNokta[] = [
  { id: "fenerium", ad: "Fenerium", yer: "Recep Peker Caddesi", goz: [-21.6, 1.75, -111], bak: [-14, 4.6, -95.9] },
  { id: "kulup-girisi", ad: "Kulüp girişi", yer: "Recep Peker Caddesi", goz: [-8.3, 1.75, -118.4], bak: [-0.1, 4.6, -102.8] },
  { id: "fenerium-maraton", ad: "Fenerium Maraton", yer: "Bağdat Caddesi", goz: [52, 1.75, 99], bak: [56.5, 7.5, 82] },
  { id: "maraton-girisi", ad: "Maraton girişi", yer: "Bağdat Caddesi", goz: [13.4, 1.75, 100.6], bak: [11.4, 5.6, 84] },
  { id: "kuzey-cephe", ad: "Kuzey cephe", yer: "Kale arkası", goz: [130, 1.75, 6], bak: [100, 13, -4] },
  { id: "fener", ad: "Fener", yer: "Stadyumun kuzeyindeki bahçe", goz: [203, 1.75, 45], bak: [166, 8, 14] },
  { id: "ataturk", ad: "Atatürk", yer: "Kulüp girişinin yanı", goz: [0.2, 1.75, -120.6], bak: [5.2, 4, -112.4] },
  { id: "heykeller", ad: "Heykeller", yer: "Migros'un önü", goz: [18.4, 1.75, -140.5], bak: [32.1, 3.9, -133.1] },
  { id: "guney-cephe", ad: "Güney cephe", yer: "Kale arkası", goz: [-128, 1.75, 4], bak: [-100, 13, -4] },
];
export const disNokta = (id: string | null) => DIS_NOKTALAR.find((n) => n.id === id);
