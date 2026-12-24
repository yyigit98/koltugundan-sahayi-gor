"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import { MiniPlan } from "@/components/arayuz/MiniPlan";
import { secimAlanlari } from "@/components/arayuz/SecimAlanlari";
import { adresYaz } from "@/lib/adres";
import { manzaraOlcusu, varsayilanSecim } from "@/lib/koltuk";
import type { Secim } from "@/lib/tipler";
import { blokBul, blokTanimi } from "@/lib/veri";

/** Biletteki yeri seçtirir ve doğrudan o koltuğun manzarasını açar. */
export function Plan() {
  const [secim, setSecim] = useState<Secim>(() => varsayilanSecim(blokBul("maraton-alt-e")!));
  const blokSec = useCallback((id: string) => setSecim(varsayilanSecim(blokBul(id)!)), []);
  const blok = blokBul(secim.blok)!;
  const olcu = manzaraOlcusu(blok, secim);
  const { alanlar, sayaclar } = secimAlanlari(secim, setSecim);
  return (
    <div className="belir mt-10 grid gap-4 genis:mt-14 genis:grid-cols-[1.55fr_1fr]">
      <div className="grid place-items-center rounded-3xl bg-yuzey p-4 genis:p-10"><MiniPlan secili={blok.id} sec={blokSec} /></div>
      <form className="flex flex-col rounded-3xl border border-cizgi p-5 genis:p-8" onSubmit={(e) => e.preventDefault()}>
        <p aria-live="polite" className="genis-yazi text-2xl leading-tight font-extrabold genis:text-3xl">{blokTanimi(blok)}</p>
        <p className="mt-2 text-soluk">Saha merkezine yaklaşık {Math.round(olcu.uzaklik)} m, göz hizası {Math.round(olcu.yukseklik)} m.</p>
        <div className="my-6 grid grid-cols-2 gap-2">{alanlar}{sayaclar}</div>
        <Link href={adresYaz(secim, "koltuk")} className="inline-flex min-h-14 items-center justify-center rounded-xl bg-sari px-6 text-lg font-bold text-gece transition-colors hover:bg-[#ffdc4d]">Bu koltuğa otur</Link>
      </form>
    </div>
  );
}
