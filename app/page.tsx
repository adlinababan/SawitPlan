"use client";
import { useState, useEffect, useRef } from "react";
import { create } from "zustand";
import {
  LayoutDashboard,
  Wallet,
  CalendarDays,
  ChartColumn,
  Settings,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Plus,
  Cloud,
  FlaskConical,
  ChevronRight,
  TriangleAlert,
  CheckCircle2,
  WifiOff,
  Wifi,
  Tractor,
  House,
  Truck,
  GraduationCap,
  HeartPulse,
  Apple,
  Leaf,
  Download,
  Menu,
  X,
  Eye,
  EyeOff,
  Lock,
  ArrowRight,
  Search,
} from "lucide-react";
import { load, locked, openBook, write } from "./db";
import {
  Book,
  Entry,
  ledgers,
  kinds,
  when,
  money,
  day,
  today,
  project,
  balance,
  other,
  gaps,
  csv,
  book,
} from "./ledger";
import { Setup, Edit, draft, Save } from "./forms";
import { Chart, Grove } from "./visuals";
import { Backup } from "./backup";
import { Simulation } from "./simulation";
import { Research } from "./research";
const pages = [
  "Beranda",
  "Buku kas",
  "Rencana",
  "Laporan",
  "Cadangan",
  "Mode riset",
  "Pengaturan",
];
const icons = [
  LayoutDashboard,
  Wallet,
  CalendarDays,
  ChartColumn,
  Cloud,
  FlaskConical,
  Settings,
];
const useNav = create<{ page: number; go: (page: number) => void }>((set) => ({
  page: 0,
  go: (page) => {
    set({ page });
    window.scrollTo(0, 0);
  },
}));
const brand = (
  <div className="brand">
    <img src="/icon.svg" width="40" height="40" alt="" />
    SawitPlan
  </div>
);
function LineItem({ t, edit }: { t: Entry; edit: (t: Entry) => void }) {
  const inc = t.type === "Pemasukan",
    move = t.type === "Transfer",
    Icon = move
      ? ArrowLeftRight
      : inc
        ? Leaf
        : t.category === "Pendidikan"
          ? GraduationCap
          : t.category === "Transportasi"
            ? Truck
            : t.category === "Pangan & gizi"
              ? Apple
              : t.category === "Kesehatan"
                ? HeartPulse
                : ArrowUpRight;
  return (
    <button className="item rowbutton" onClick={() => edit(t)}>
      <span className={"tile " + (inc ? "green" : move ? "blue" : "sand")}>
        <Icon />
      </span>
      <span className="grow">
        <b>{t.note || t.category}</b>
        <small>
          {when(t.date)} · {t.side}
          {move ? " → " + other(t.side) : ""}
          {t.status === "Batal"
            ? " · Batal"
            : t.status === "Rencana" && t.date < today()
              ? " · Lewat tempo"
              : ""}
        </small>
      </span>
      <strong className={inc ? "positive" : ""}>
        {move ? "" : inc ? "+" : "−"}
        {money(t.value)}
      </strong>
      <ChevronRight className="chev" />
    </button>
  );
}
function Reports({ b }: { b: Book }) {
  const [from, start] = useState(today().slice(0, 8) + "01"),
    [to, end] = useState(b.demo ? day(today(), 6) : today()),
    [plan, planned] = useState(b.demo);
  const rows = b.items.filter(
    (t) =>
      t.status === (plan ? "Rencana" : "Aktual") &&
      t.date >= from &&
      t.date <= to,
  );
  const total = (type: string) =>
    rows.filter((t) => t.type === type).reduce((s, i) => s + i.value, 0);
  const groups = new Map<string, number>();
  for (const t of rows)
    if (t.type === "Pengeluaran")
      groups.set(t.category, (groups.get(t.category) || 0) + t.value);
  return (
    <section>
      <div className="line wrap spread">
        <h2>Ringkasan periode</h2>
        <button
          className="outline"
          onClick={() =>
            csv("SawitPlan-" + from + "-" + to, [
              [
                "Tanggal",
                "Status",
                "Kas",
                "Jenis",
                "Kas tujuan",
                "Kategori",
                "Rupiah",
                "Keterangan",
              ],
              ...rows.map((t) => [
                t.date,
                t.status,
                t.side,
                t.type,
                t.type === "Transfer" ? other(t.side) : "",
                t.category,
                t.value,
                t.note,
              ]),
            ])
          }
        >
          <Download />
          Ekspor CSV
        </button>
      </div>
      <div className="actions">
        <label>
          Dari
          <input
            type="date"
            value={from}
            max={to}
            onChange={(e) => start(e.target.value)}
          />
        </label>
        <label>
          Sampai
          <input
            type="date"
            min={from}
            value={to}
            onChange={(e) => end(e.target.value)}
          />
        </label>
        <label>
          Jenis
          <select value={+plan} onChange={(e) => planned(!!+e.target.value)}>
            <option value="0">Aktual</option>
            <option value="1">Rencana</option>
          </select>
        </label>
      </div>
      <div className="stats">
        {[...kinds, "Arus bersih"].map((k, i) => (
          <div key={k}>
            <small>{k}</small>
            <strong>
              {money(i === 3 ? total(kinds[0]) - total(kinds[1]) : total(k))}
            </strong>
          </div>
        ))}
      </div>
      <p>
        Transfer antarkas tidak mengubah arus bersih.{" "}
        {plan ? "Semua rencana termasuk estimasi pemasukan ditampilkan." : ""}
      </p>
      <h3>Pengeluaran per kategori</h3>
      {!groups.size && <p>Belum ada pengeluaran pada periode ini.</p>}
      {Array.from(groups).map(([k, v]) => (
        <div key={k} className="groupbar">
          <div className="line spread">
            <b>{k}</b>
            {money(v)}
          </div>
          <progress value={v} max={total("Pengeluaran")} />
        </div>
      ))}
    </section>
  );
}
export default function App() {
  const { page, go } = useNav(),
    [b, set] = useState<Book | null>(null),
    [err, error] = useState(""),
    [msg, say] = useState(""),
    [pass, secret] = useState(""),
    [prompt, ask] = useState(false),
    [input, type] = useState(""),
    [on, online] = useState(true),
    [ready, cache] = useState(false),
    [menu, more] = useState(false),
    [editing, edit] = useState<Entry | null>(null),
    [setup, settings] = useState<"" | "new" | "edit">(""),
    [scenario, include] = useState(false),
    [horizon, horizonSet] = useState(7),
    [search, query] = useState(""),
    [filter, side] = useState("Semua"),
    [visible, reveal] = useState(true),
    [category, cat] = useState(""),
    [now, date] = useState(today);
  const rev = useRef(0),
    saving = useRef(false);
  async function init(p = "") {
    try {
      const r = await load();
      rev.current = r.version;
      if (locked(r.value) && !p) {
        ask(true);
        return;
      }
      let data = await openBook(r.value, p);
      if (!r.version) {
        try {
          await write(data, "", 0);
          rev.current = 1;
        } catch {
          const newer = await load();
          if (!newer.version) throw Error();
          data = await openBook(newer.value, p);
          rev.current = newer.version;
        }
      }
      secret(p);
      set(data);
      ask(false);
      type("");
      error("");
    } catch {
      error(
        p
          ? "Tidak dapat membuka buku. Periksa frasa sandi."
          : "Penyimpanan lokal tidak dapat dibuka. Periksa izin browser lalu muat ulang.",
      );
    }
  }
  useEffect(() => {
    if (sessionStorage.getItem("resume-study")) {
      go(5);
      sessionStorage.removeItem("resume-study");
    }
    void init();
    const update = () => {
      online(navigator.onLine);
      date(today());
    };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    window.addEventListener("focus", update);
    const timer = setInterval(update, 30000);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => cache(true))
        .catch(() =>
          say("Mode offline belum siap. Muat ulang saat terhubung."),
        );
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      window.removeEventListener("focus", update);
    };
  }, []);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => say(""), 4200);
    return () => clearTimeout(id);
  }, [msg]);
  function close() {
    edit(null);
    settings("");
    error("");
  }
  const save: Save = async (next, text = "Tersimpan", phrase = pass) => {
    if (saving.current) return false;
    saving.current = true;
    try {
      await write(next, phrase, rev.current);
      rev.current++;
      set(next);
      secret(phrase);
      if (setup === "new") go(0);
      close();
      say(text);
      return true;
    } catch (e) {
      const t =
        e instanceof Error && e.message.startsWith("Data berubah")
          ? e.message
          : "Gagal menyimpan. Periksa isian dan ruang penyimpanan.";
      error(t);
      if (editing || setup) window.alert(t);
      return false;
    } finally {
      saving.current = false;
    }
  };
  if (!b)
    return (
      <div className="loading">
        <section>
          {brand}
          {prompt ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void init(input);
              }}
            >
              <label>
                Frasa sandi perangkat
                <input
                  type="password"
                  required
                  value={input}
                  onChange={(e) => type(e.target.value)}
                />
              </label>
              <button className="primary">Buka buku kas</button>
            </form>
          ) : (
            !err && <p>Membuka buku kas…</p>
          )}
          {err && <p role="alert">{err}</p>}
        </section>
      </div>
    );
  const p = balance(b),
    rows = project(b, now, horizon, scenario),
    alerts = gaps(rows),
    plans = b.items
      .filter((t) => t.status === "Rencana")
      .sort((x, y) => x.date.localeCompare(y.date)),
    history = b.items
      .filter(
        (t) =>
          t.status !== "Rencana" &&
          (filter === "Semua" || t.side === filter || t.type === "Transfer") &&
          [t.note, t.category, t.type, t.status, t.date, t.value]
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase()),
      )
      .sort((x, y) => y.date.localeCompare(x.date));
  const nav = (i: number) => {
    more(false);
    go(i);
  };
  const add = (plan = false) => edit(draft(b, "Pengeluaran", plan));
  const renderMoney = (n: number) => (visible ? money(n) : "Rp••••••");
  const timeline = (
    <section className="timeline">
      <div className="line spread wrap">
        <h2>Proyeksi arus kas</h2>
        <select
          aria-label="Rentang proyeksi"
          className="compact"
          value={horizon}
          onChange={(e) => horizonSet(+e.target.value)}
        >
          {[5, 7, 14, 30, 90].map((n) => (
            <option key={n} value={n}>
              {n} hari
            </option>
          ))}
        </select>
      </div>
      <div className="tabs">
        <button
          className={!scenario ? "on" : ""}
          onClick={() => include(false)}
        >
          Tanpa estimasi
        </button>
        <button className={scenario ? "on" : ""} onClick={() => include(true)}>
          Dengan estimasi
        </button>
      </div>
      <Chart rows={rows} />
      <small>
        Saldo akhir hari ·{" "}
        {scenario
          ? "Mencakup pemasukan rencana yang dipilih."
          : "Tidak memasukkan pendapatan yang belum diterima."}
      </small>
    </section>
  );
  const warning = (
    <>
      {alerts.length ? (
        alerts.map((a) => (
          <div key={a.side} className="warning line">
            <span className="tile">
              <TriangleAlert />
            </span>
            <div className="grow">
              <b>
                Kas {a.side.toLowerCase()} kurang {money(a.value)}
              </b>
              <small>
                Perkiraan pada {when(a.date, true)} · Saldo akhir hari
              </small>
            </div>
            <button
              onClick={() =>
                page === 2
                  ? edit({
                      ...draft(b, "Transfer", true),
                      date: a.date > now ? day(a.date, -1) : now,
                      side: other(a.side),
                      value: a.value,
                    })
                  : nav(2)
              }
            >
              {page === 2 ? "Rencanakan transfer" : "Lihat rencana"}
              <ArrowRight />
            </button>
          </div>
        ))
      ) : (
        <div className="warning good line">
          <CheckCircle2 />
          <span>
            Tidak ada kekurangan yang diproyeksikan dalam {horizon} hari.
          </span>
        </div>
      )}
    </>
  );
  const agenda = (
    <section>
      <div className="line spread">
        <h2>Agenda keuangan</h2>
        {page === 0 ? (
          <button className="link" onClick={() => nav(2)}>
            Semua
            <ChevronRight />
          </button>
        ) : (
          <button className="link" onClick={() => add(true)}>
            <Plus />
            Rencana
          </button>
        )}
      </div>
      {!plans.length && (
        <p>
          Belum ada rencana. Tambahkan tanggal tagihan atau pembayaran panen.
        </p>
      )}
      {plans.slice(0, page === 0 ? 5 : undefined).map((t) => (
        <LineItem key={t.id} t={t} edit={edit} />
      ))}
    </section>
  );
  return (
    <div className="app">
      {menu && (
        <button
          className="scrim"
          aria-label="Tutup menu"
          onClick={() => more(false)}
        />
      )}
      <aside className={menu ? "shown" : ""}>
        {brand}
        <button className="cancel iconbtn" onClick={() => more(false)}>
          <X />
        </button>
        <div className="navtitle">MENU UTAMA</div>
        {pages.map((n, i) => {
          const Icon = icons[i];
          return (
            <div key={i}>
              {i === 4 && <div className="navtitle">LAINNYA</div>}
              <button
                className={"nav " + (page === i ? "active" : "")}
                onClick={() => nav(i)}
              >
                <Icon />
                {n}
              </button>
            </div>
          );
        })}
        <div className="asidefoot">
          <Leaf />
          <b>{b.label}</b>
          <small>
            {ready ? "Siap digunakan offline" : "Menyiapkan akses offline"}
          </small>
        </div>
      </aside>
      <main>
        <header className="line spread">
          <div className="mobile">{brand}</div>
          <div className="breadcrumb">
            <Leaf />
            {b.label}
          </div>
          <div className="line">
            <span className={"network " + (on ? "" : "off")}>
              {on ? <Wifi /> : <WifiOff />}
              {on ? "Online" : "Offline"}
            </span>
            {pass && (
              <button
                aria-label="Kunci aplikasi"
                className="iconbtn"
                onClick={() => location.reload()}
              >
                <Lock />
              </button>
            )}
            <button
              aria-label="Buka cadangan"
              className="iconbtn"
              onClick={() => nav(4)}
            >
              <Cloud />
            </button>
          </div>
        </header>
        <div className={page === 0 ? "content landing" : "content"}>
          <div className="line spread heading">
            <div>
              <h1>{page === 0 ? "Ringkasan keuangan" : pages[page]}</h1>
              <small>
                {new Date(now + "T12:00:00").toLocaleDateString("id-ID", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </small>
            </div>
            {page < 3 && (
              <button className="primary" onClick={() => add(page === 2)}>
                <Plus />
                {page === 2 ? "Tambah rencana" : "Catat transaksi"}
              </button>
            )}
          </div>
          {b.demo && page !== 5 && (
            <div className="demo line spread">
              <span>Data contoh</span>
              <button className="link" onClick={() => settings("new")}>
                Mulai buku saya <ArrowRight />
              </button>
            </div>
          )}
          {err && <p role="alert">{err}</p>}
          {page === 0 && (
            <>
              <div className="hero">
                <Grove />
                <div className="heroContent">
                  <div className="line">
                    Total uang tersedia{" "}
                    <button
                      aria-label="Tampilkan atau sembunyikan saldo"
                      onClick={() => reveal(!visible)}
                    >
                      {visible ? <Eye /> : <EyeOff />}
                    </button>
                  </div>
                  <div className="total">{renderMoney(p[0] + p[1])}</div>
                  <div className="balances">
                    {ledgers.map((k, i) => (
                      <button
                        key={k}
                        onClick={() => {
                          side(k);
                          query("");
                          nav(1);
                        }}
                      >
                        <span>
                          {i ? <House /> : <Tractor />}Kas {k.toLowerCase()}
                        </span>
                        <b>{renderMoney(p[i])}</b>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="quick">
                {kinds.map((k, i) => {
                  const Icon = [ArrowDownLeft, ArrowUpRight, ArrowLeftRight][i];
                  return (
                    <button key={k} onClick={() => edit(draft(b, k))}>
                      <span className={"tile " + ["green", "sand", "blue"][i]}>
                        <Icon />
                      </span>
                      {k}
                      <ChevronRight className="chev" />
                    </button>
                  );
                })}
              </div>
              {warning}
              <div className="columns home">
                {timeline}
                {agenda}
              </div>
            </>
          )}
          {page === 1 && (
            <section>
              <div className="line wrap spread">
                <h2>Riwayat transaksi</h2>
                <div className="tabs">
                  {["Semua", ...ledgers].map((s) => (
                    <button
                      key={s}
                      className={filter === s ? "on" : ""}
                      onClick={() => side(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="stats">
                {ledgers.map((s, i) => (
                  <div key={s}>
                    <small>Saldo {s}</small>
                    <strong>{money(p[i])}</strong>
                    <small>Awal {money(b.opening[i])}</small>
                  </div>
                ))}
              </div>
              <div className="line find">
                <Search />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => query(e.target.value)}
                  placeholder="Cari catatan, kategori, atau nominal"
                />
              </div>
              {history.map((t) => (
                <LineItem t={t} key={t.id} edit={edit} />
              ))}
              {!history.length && (
                <p>
                  Tidak ada transaksi yang cocok. Catatan yang belum terealisasi
                  tersedia di Rencana.
                </p>
              )}
            </section>
          )}
          {page === 2 && (
            <>
              {warning}
              <div className="columns home">
                <div className="stacked">
                  {timeline}
                  <section>
                    <h2>Saldo per tanggal</h2>
                    <p>
                      Rencana lewat tempo yang masih terbuka dihitung hari ini.
                      Pilih baris agenda untuk mengubah nominal, tanggal, atau
                      statusnya.
                    </p>
                    <div className="scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>Tanggal</th>
                            <th>Kebun</th>
                            <th>Keluarga</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r) => (
                            <tr key={r.date}>
                              <td>{when(r.date)}</td>
                              {r.p.map((v, i) => (
                                <td className={v < 0 ? "negative" : ""} key={i}>
                                  {money(v)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
                <div className="stacked">
                  {agenda}
                  <Simulation b={b} now={now} horizon={horizon} edit={edit} />
                </div>
              </div>
            </>
          )}
          {page === 3 && <Reports b={b} />}
          {page === 4 && (
            <Backup
              b={b}
              save={save}
              secured={!!pass}
              lock={() => location.reload()}
            />
          )}
          {page === 5 && <Research />}
          {page === 6 && (
            <div className="columns">
              <section>
                <h2>Profil buku kas</h2>
                <p>
                  {b.label} · Dibuat {when(b.start, true)}
                </p>
                <button className="outline" onClick={() => settings("edit")}>
                  Ubah nama dan saldo awal
                </button>
                <hr />
                <h3>Kategori transaksi</h3>
                <p>
                  Klik kategori untuk mengganti namanya termasuk di riwayat.
                </p>
                <div className="actions">
                  {b.categories.map((c) => (
                    <button
                      key={c}
                      className="tag"
                      onClick={() => {
                        const s = window.prompt("Nama kategori", c)?.trim();
                        if (s && s.length <= 70 && !b.categories.includes(s))
                          void save({
                            ...b,
                            categories: b.categories.map((x) =>
                              x === c ? s : x,
                            ),
                            items: b.items.map((t) =>
                              t.category === c && t.type !== "Transfer"
                                ? { ...t, category: s }
                                : t,
                            ),
                          });
                      }}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const s = category.trim();
                    if (s && !b.categories.includes(s)) {
                      void save({ ...b, categories: [...b.categories, s] });
                      cat("");
                    }
                  }}
                >
                  <label>
                    Kategori baru
                    <input
                      maxLength={45}
                      value={category}
                      onChange={(e) => cat(e.target.value)}
                    />
                  </label>
                  <button
                    className="primary"
                    disabled={
                      !category.trim() || b.categories.includes(category.trim())
                    }
                  >
                    Tambah kategori
                  </button>
                </form>
              </section>
              <section>
                <h2>Akses offline</h2>
                <p>
                  {ready
                    ? "Aplikasi sudah tersimpan untuk akses offline."
                    : "Sambungkan ke internet dan tunggu sampai aplikasi siap digunakan offline."}{" "}
                  Pasang dari menu browser melalui “Instal aplikasi” atau
                  “Tambahkan ke Layar Utama”. Gunakan browser dan alamat yang
                  sama setiap kali membuka buku ini.
                </p>
                <p>
                  Aktifkan kunci lokal di Cadangan jika perangkat digunakan
                  bersama. Jangan menyimpan identitas anak atau informasi
                  kesehatan pribadi.
                </p>
                <button className="outline" onClick={() => nav(4)}>
                  Buka cadangan
                </button>
                {b.demo && (
                  <button
                    className="link"
                    onClick={() => save(book(true), "Contoh diperbarui")}
                  >
                    Atur ulang contoh untuk hari ini
                  </button>
                )}
              </section>
            </div>
          )}
          <footer>
            <span>{ready ? "Siap offline" : "Menyiapkan akses offline"}</span> ·
            Data di perangkat ini
          </footer>
        </div>
      </main>
      <nav>
        {[0, 1, 2, 3, 4].map((i) => {
          const Icon = i === 4 ? Menu : icons[i];
          return (
            <button
              key={i}
              className={i === page || (i === 4 && page > 3) ? "selected" : ""}
              onClick={() => (i === 4 ? more(true) : nav(i))}
            >
              <Icon />
              {i === 4 ? "Lainnya" : pages[i]}
            </button>
          );
        })}
      </nav>
      {editing && <Edit b={b} save={save} t={editing} close={close} />}
      {setup && (
        <Setup b={b} save={save} fresh={setup === "new"} close={close} />
      )}
      {msg && (
        <div className="notice" role="status">
          {msg}
        </div>
      )}
    </div>
  );
}
