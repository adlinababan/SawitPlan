import { useEffect, useState } from "react";
import { book, project, day, when, money, csv } from "./ledger";
import { db } from "./db";
import { Chart } from "./visuals";
import { Download } from "lucide-react";
type Row = {
  code: string;
  h: string;
  mode: string;
  start: number;
  ms: number;
  ok: boolean;
  answer: string;
  network: string;
};
const start = "2026-12-01",
  sample = book(true, start),
  rows = project(sample, start, 5, true);
const modes = [
  ["Online saja", "Offline-first"],
  ["Kas gabungan", "Dua kas"],
  ["Daftar tanggal", "Proyeksi harian"],
];
const log = "study-v1",
  pending = "pending";
export function Research() {
  const [logs, list] = useState<Row[]>([]),
    [h, hyp] = useState(1),
    [m, mode] = useState(0),
    [code, id] = useState(""),
    [beg, begin] = useState(0),
    [msg, say] = useState(""),
    [proof, verify] = useState<Row | null>(null);
  useEffect(() => {
    db.store.bulkGet([log, pending]).then(([a, b]) => {
      list((a?.value as Row[]) || []);
      if (b) verify(b.value as Row);
    });
  }, []);
  async function record(row: Row) {
    await db.transaction("rw", db.store, async () => {
      const data = (await db.store.get(log))?.value as Row[] | undefined;
      const all = [row, ...(data || [])];
      await db.store.put({ id: log, value: all, version: 1 });
      await db.store.delete(pending);
      list(all);
    });
    begin(0);
    verify(null);
    say("Hasil tersimpan. Mulai sesi berikutnya jika siap.");
  }
  async function submit(data: FormData) {
    const values = Object.fromEntries(data),
      row = {
        code,
        h: "H" + h,
        mode: modes[h - 1][m],
        start: beg,
        ms: Date.now() - beg,
        network: navigator.onLine ? "online" : "offline",
        answer: JSON.stringify(values),
        ok: false,
      };
    if (h === 1) {
      let available = true;
      if (!m)
        try {
          const r = await fetch("/manifest.webmanifest?check=" + Date.now(), {
            cache: "no-store",
          });
          available = r.ok && !!(await r.json()).name;
        } catch {
          available = false;
        }
      if (!available) {
        await record(row);
        return;
      }
      row.ok = Number(values.nominal) === 900000;
      await db.store.put({ id: pending, version: 1, value: row });
      sessionStorage.setItem("resume-study", "1");
      location.reload();
      return;
    }
    row.ok =
      h === 2
        ? values.kas === "Kebun" &&
          Number(values.kebun) === 100000 &&
          Number(values.keluarga) === 500000 &&
          Number(values.total) === 600000
        : values.kas === "Keluarga" &&
          values.tanggal === day(start, 2) &&
          Number(values.jumlah) === 200000;
    await record(row);
  }
  const side = (
    <label>
      Kas
      <select name="kas" required defaultValue="">
        <option disabled value="">
          Pilih kas
        </option>
        <option>Kebun</option>
        <option>Keluarga</option>
        <option>Tidak ada</option>
      </select>
    </label>
  );
  const num = (n: string, label: string) => (
    <label>
      {label}
      <input required type="number" name={n} />
    </label>
  );
  return (
    <div className="columns">
      <section>
        <h2>Sesi uji terkontrol</h2>
        <p>
          Data contoh terpisah dari buku kas pribadi. Gunakan kode anonim tanpa
          nama peserta. Waktu dan jawaban disimpan hanya di perangkat.
        </p>
        {proof ? (
          <>
            <p>Catatan uji terbaca setelah aplikasi dimuat ulang.</p>
            <button className="primary" onClick={() => record(proof)}>
              Simpan verifikasi
            </button>
          </>
        ) : !beg ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              say("");
              begin(Date.now());
            }}
          >
            <label>
              Kode peserta
              <input
                value={code}
                onChange={(e) => id(e.target.value)}
                required
                pattern="[A-Za-z0-9_-]{1,20}"
                placeholder="P001"
              />
            </label>
            <label>
              Hipotesis
              <select value={h} onChange={(e) => hyp(+e.target.value)}>
                <option value="1">H1 · Kelangsungan tugas</option>
                <option value="2">H2 · Akurasi alokasi</option>
                <option value="3">H3 · Deteksi kekurangan</option>
              </select>
            </label>
            <label>
              Kondisi
              <select value={m} onChange={(e) => mode(+e.target.value)}>
                {modes[h - 1].map((t, i) => (
                  <option key={i} value={i}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <button className="primary">Mulai sesi</button>
            {msg && <p role="status">{msg}</p>}
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit(new FormData(e.currentTarget));
            }}
          >
            <h3>
              H{h} · {modes[h - 1][m]}
            </h3>
            {h === 1 ? (
              <>
                <p>
                  Aktifkan mode pesawat setelah aplikasi siap offline. Catat
                  pengeluaran angkut kebun Rp900.000. Jika berhasil, aplikasi
                  akan dimuat ulang untuk memeriksa catatan.
                </p>
                {num("nominal", "Biaya angkut (Rp)")}
              </>
            ) : h === 2 ? (
              <>
                {m ? (
                  <div className="two">
                    <p>
                      Kebun
                      <br />
                      Awal Rp1.200.000
                      <br />
                      Angkut −Rp900.000
                      <br />
                      Transfer −Rp200.000
                    </p>
                    <p>
                      Keluarga
                      <br />
                      Awal Rp300.000
                      <br />
                      Transfer +Rp200.000
                    </p>
                  </div>
                ) : (
                  <p>
                    Saldo awal Rp1.500.000 (kebun Rp1.200.000 dan keluarga
                    Rp300.000). Biaya angkut kebun Rp900.000. Transfer kebun ke
                    keluarga Rp200.000.
                  </p>
                )}
                <p>
                  Pilih kas untuk biaya angkut dan hitung saldo setelah kedua
                  transaksi.
                </p>
                {side}
                {num("kebun", "Sisa kebun")}
                {num("keluarga", "Sisa keluarga")}
                {num("total", "Saldo gabungan")}
              </>
            ) : (
              <>
                <p>
                  Awal 1 Des 2026. Kebun Rp1.200.000 dan keluarga Rp300.000.
                  Panen diasumsikan dibayar sesuai jadwal.
                </p>
                {sample.items.map((t) => (
                  <small key={t.id}>
                    {when(t.date)} · {t.side} · {t.category}{" "}
                    {money(t.type === "Pemasukan" ? t.value : -t.value)}
                  </small>
                ))}
                {!!m && <Chart rows={rows} />}
                <p>Tentukan kekurangan pertama pada akhir hari.</p>
                {side}
                <label>
                  Tanggal
                  <input type="date" name="tanggal" required />
                </label>
                {num("jumlah", "Besar kekurangan (Rp)")}
              </>
            )}
            <button className="primary">Kirim jawaban</button>
            <button type="button" onClick={() => begin(0)}>
              Batal
            </button>
          </form>
        )}
      </section>
      <section>
        <h2>Log pengujian</h2>
        <p>
          {logs.length} sesi tersimpan. H1 memakai pemeriksaan koneksi server
          pada kondisi pembanding. Hasil ini hanya untuk uji prototipe.
        </p>
        <button
          className="outline"
          disabled={!logs.length}
          onClick={() =>
            csv("SawitPlan-riset", [
              [
                "kode",
                "hipotesis",
                "kondisi",
                "mulai_utc",
                "durasi_ms",
                "benar",
                "respons",
                "jaringan",
              ],
              ...logs.map((t) => [
                t.code,
                t.h,
                t.mode,
                new Date(t.start).toISOString(),
                t.ms,
                +t.ok,
                t.answer,
                t.network,
              ]),
            ])
          }
        >
          <Download />
          Ekspor CSV
        </button>
        {logs.slice(0, 10).map((t) => (
          <div className="item" key={t.start}>
            {t.code} · {t.h} · {t.mode} · {(t.ms / 1000).toFixed(1)} dtk
          </div>
        ))}
      </section>
    </div>
  );
}
