import Link from "next/link";

export default function Bulunamadi() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="max-w-md">
        <h1 className="text-3xl font-extrabold tracking-tight">Bu blok bulunamadı</h1>
        <p className="mt-3 text-soluk">Bağlantıdaki blok adı stadyumda yok. Bağlantı eksik kopyalanmış olabilir.</p>
        <Link href="/stadyum" className="mt-6 inline-block rounded-lg bg-lacivert px-5 py-3 font-bold text-white">
          Stadyumda blok seç
        </Link>
      </div>
    </main>
  );
}
