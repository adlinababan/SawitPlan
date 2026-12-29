import { useState } from "react";
import { ArrowLeftRight, Trash2, X, Check, Undo2 } from "lucide-react";
import {
  entry,
  Entry,
  kinds,
  ledgers,
  Book,
  other,
  today,
  book,
  Kind,
  money,
  when,
} from "./ledger";
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={close}
      aria-label={title}
    >
      <div className="line spread">
        <h2>{title}</h2>
        <button className="iconbtn" aria-label="Tutup" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Amount({
  label,
  value,
  set,
  min = 1,
}: {
  label: string;
  value: number;
  set: (n: number) => void;
  min?: number;
}) {
  return (
    <label>
      {label}
      <span className="amount">
        Rp
        <input
          required
          inputMode="numeric"
          placeholder="0"
          value={value ? value.toLocaleString("id-ID") : min === 0 ? "0" : ""}
          onChange={(e) =>
            set(Number(e.target.value.replace(/\D/g, "").slice(0, 12)))
          }
        />
      </span>
    </label>
  );
}
export type Save = (b: Book, msg?: string, pass?: string) => Promise<boolean>;
export function draft(b: Book, type: Kind, plan = false): Entry {
  return {
    type,
    category:
      type === "Transfer"
        ? "Transfer"
        : type === "Pemasukan"
          ? "Panen TBS"
          : "Transportasi",
    side: "Kebun",
    value: 0,
    date: today(),
    id: crypto.randomUUID(),
    status: plan ? "Rencana" : "Aktual",
    include: true,
    note: "",
  };
}
export function Edit({
  b,
  t,
  save,
  close,
}: {
  b: Book;
  t: Entry;
  save: Save;
  close: () => void;
}) {
  const [a, set] = useState(t),
    [err, error] = useState("");
  const change = (p: Partial<Entry>) => set({ ...a, ...p }),
    old = b.items.some((i) => i.id === a.id),
    plan = a.status === "Rencana",
    transfer = a.type === "Transfer";
  function persist(v: Entry) {
    const check = entry.safeParse(v);
    if (!check.success || (v.status === "Aktual" && v.date > today())) {
      error(
        "Periksa nominal dan tanggal. Gunakan Rencana untuk tanggal mendatang.",
      );
      return;
    }
    void save(
      {
        ...b,
        items: old
          ? b.items.map((i) => (i.id === v.id ? check.data : i))
          : [check.data, ...b.items],
      },
      v.status === "Batal" ? "Catatan dibatalkan" : "Tersimpan di perangkat",
    );
  }
  return (
    <Modal
      title={
        old ? "Detail catatan" : plan ? "Tambah rencana" : "Catat transaksi"
      }
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          persist(a);
        }}
      >
        <div className="tabs">
          {kinds.map((k) => (
            <button
              type="button"
              key={k}
              className={k === a.type ? "on" : ""}
              onClick={() =>
                change({
                  type: k,
                  category:
                    k === "Transfer"
                      ? "Transfer"
                      : k === "Pemasukan"
                        ? "Panen TBS"
                        : "Transportasi",
                })
              }
            >
              {k}
            </button>
          ))}
        </div>
        <Amount
          label="Nominal"
          value={a.value}
          set={(value) => change({ value })}
        />
        <div className="two">
          <label>
            {transfer ? "Dari kas" : "Buku kas"}
            <select
              value={a.side}
              onChange={(e) =>
                change({ side: e.target.value as Entry["side"] })
              }
            >
              {ledgers.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          {transfer ? (
            <label>
              Ke kas
              <div className="line target">
                <ArrowLeftRight />
                {other(a.side)}
              </div>
            </label>
          ) : (
            <label>
              Kategori
              <select
                value={a.category}
                onChange={(e) => change({ category: e.target.value })}
              >
                {Array.from(new Set([...b.categories, a.category])).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="two">
          <label>
            Status
            <select
              value={a.status}
              onChange={(e) =>
                change({
                  status: e.target.value as Entry["status"],
                  plannedDate: plan ? a.date : undefined,
                })
              }
            >
              <option>Aktual</option>
              <option>Rencana</option>
              {a.status === "Batal" && <option>Batal</option>}
            </select>
          </label>
          <label>
            Tanggal
            <input
              type="date"
              required
              max={plan ? undefined : today()}
              value={a.date}
              onChange={(e) => change({ date: e.target.value })}
            />
          </label>
        </div>
        {plan && a.type === "Pemasukan" && (
          <label className="check">
            <input
              type="checkbox"
              checked={a.include}
              onChange={(e) => change({ include: e.target.checked })}
            />
            Sertakan di skenario pemasukan
          </label>
        )}
        <label>
          Keterangan (opsional)
          <input
            placeholder="Misalnya biaya angkut"
            value={a.note}
            onChange={(e) => change({ note: e.target.value })}
            maxLength={150}
          />
        </label>
        {transfer && (
          <p>
            Pengalihan alokasi {money(a.value)} ke kas {other(a.side)}. Total
            uang tetap. Tidak ada transfer bank.
          </p>
        )}
        {a.plannedDate && (
          <p>Semula direncanakan {when(a.plannedDate, true)}.</p>
        )}
        {err && <p role="alert">{err}</p>}
        <button className="primary" disabled={!a.value}>
          Simpan {plan ? "rencana" : "catatan"}
        </button>
        {old && plan && (
          <button
            type="button"
            className="outline"
            onClick={() =>
              persist({
                ...a,
                status: "Aktual",
                plannedDate: a.date,
                date: today(),
              })
            }
          >
            <Check />
            Realisasikan hari ini
          </button>
        )}
        {old && a.status !== "Batal" && (
          <button
            type="button"
            className="danger"
            onClick={() => {
              if (
                confirm(
                  "Batalkan catatan ini? Saldo dan proyeksi akan dihitung ulang.",
                )
              )
                persist({ ...t, status: "Batal" });
            }}
          >
            <Trash2 />
            Batalkan catatan
          </button>
        )}
        {old && a.status === "Batal" && (
          <button
            type="button"
            className="outline"
            onClick={() => persist({ ...a, status: "Rencana" })}
          >
            <Undo2 />
            Kembalikan ke rencana
          </button>
        )}
      </form>
    </Modal>
  );
}
export function Setup({
  b,
  save,
  close,
  fresh,
}: {
  b: Book;
  save: Save;
  close: () => void;
  fresh: boolean;
}) {
  const [v, set] = useState(fresh ? book() : b);
  return (
    <Modal
      title={fresh ? "Mulai buku kas saya" : "Pengaturan saldo awal"}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save(v, "Buku kas disimpan");
        }}
      >
        {fresh && (
          <p>
            Mulai dengan data sendiri. Contoh transaksi akan dihapus dari buku
            aktif.
          </p>
        )}
        <label>
          Nama kebun
          <input
            value={v.label}
            maxLength={55}
            required
            onChange={(e) => set({ ...v, label: e.target.value })}
          />
        </label>
        {ledgers.map((side, i) => (
          <Amount
            min={0}
            key={side}
            label={"Saldo awal " + side}
            value={v.opening[i]}
            set={(n) =>
              set({ ...v, opening: i ? [v.opening[0], n] : [n, v.opening[1]] })
            }
          />
        ))}
        <p>
          Masukkan saldo sebelum transaksi pertama. Seluruh transaksi aktual
          akan dihitung dari saldo ini.
        </p>
        <button className="primary">Simpan buku kas</button>
      </form>
    </Modal>
  );
}
