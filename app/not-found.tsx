/* Her sayfanın paketine girer; bu yüzden next/link kullanmaz. */
/* eslint-disable @next/next/no-html-link-for-pages */
export default function Bulunamadi() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="max-w-md">
        <h1 className="text-3xl font-extrabold tracking-tight">Bu blok bulunamadı</h1>
        <p className="mt-3 text-soluk">Bağlantıdaki blok adı stadyumda yok. Bağlantı eksik kopyalanmış olabilir.</p>
        <a href="/stadyum" className="mt-6 inline-block rounded-lg bg-sari px-5 py-3 font-bold text-gece">
          Stadyumda blok seç
        </a>
      </div>
    </main>
  );
}
