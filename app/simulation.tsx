import { useState } from "react";
import {
  Book,
  Entry,
  day,
  when,
  project,
  gaps,
  money,
  ledgers,
  Side,
  other,
} from "./ledger";
import { Amount, draft } from "./forms";
import { ArrowLeftRight } from "lucide-react";
export function Simulation({
  b,
  now,
  horizon,
  edit,
}: {
  b: Book;
  now: string;
  horizon: number;
  edit: (t: Entry) => void;
}) {
  const [value, amount] = useState(0),
    [delay, shift] = useState(0),
    [percent, reduce] = useState(0),
    [side, from] = useState<Side>("Kebun"),
    [date, set] = useState(day(now, 1));
  const transfer = {
    ...draft(b, "Transfer", true),
    side,
    date: date || now,
    value,
  };
  const sim = b.items.map((t) =>
    t.type === "Pemasukan" &&
    t.status === "Rencana" &&
    t.category === "Panen TBS"
      ? {
          ...t,
          date: day(t.date, delay),
          value: Math.round((t.value * (100 - percent)) / 100),
        }
      : t,
  );
  const rows = project({ ...b, items: [...sim, transfer] }, now, horizon, true);
  const alerts = gaps(rows),
    last = rows[rows.length - 1];
  return (
    <section className="simulation">
      <h2>Uji skenario</h2>
      <p>
        Coba perubahan tanpa mengubah agenda. Estimasi pemasukan terpilih
        disertakan selama {horizon} hari.
      </p>
      <div className="two">
        <label>
          Panen terlambat
          <select value={delay} onChange={(e) => shift(+e.target.value)}>
            {[0, 1, 2, 3, 5, 7, 14, 30].map((n) => (
              <option value={n} key={n}>
                {n} hari
              </option>
            ))}
          </select>
        </label>
        <label>
          Hasil panen turun
          <select value={percent} onChange={(e) => reduce(+e.target.value)}>
            {[0, 5, 10, 15, 20, 25, 30, 40, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}%
              </option>
            ))}
          </select>
        </label>
      </div>
      <small>Perubahan hanya untuk kategori Panen TBS.</small>
      <hr />
      <div className="two">
        <label>
          Transfer dari
          <select value={side} onChange={(e) => from(e.target.value as Side)}>
            {ledgers.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Tanggal transfer
          <input
            type="date"
            min={now}
            max={last.date}
            value={date}
            onChange={(e) => set(e.target.value)}
          />
        </label>
      </div>
      <Amount
        min={0}
        label={"Nominal ke kas " + other(side)}
        value={value}
        set={amount}
      />
      <input
        type="range"
        aria-label="Geser nominal transfer"
        min="0"
        max={Math.max(300000, value)}
        step={10000}
        value={value}
        onChange={(e) => amount(+e.target.value)}
      />
      <h3>Simulasi akhir {when(last.date)}</h3>
      {ledgers.map((s, i) => (
        <div className="line spread" key={s}>
          {s}
          <b>{money(last.p[i])}</b>
        </div>
      ))}
      {alerts.length ? (
        alerts.map((a) => (
          <b className="negative" key={a.side}>
            {when(a.date)} · {a.side} kurang {money(a.value)}
          </b>
        ))
      ) : (
        <b className="positive">Tidak ada kekurangan dalam simulasi.</b>
      )}
      <button
        className="outline full"
        disabled={!value || date < now || date > last.date}
        onClick={() => edit(transfer)}
      >
        <ArrowLeftRight />
        Jadikan rencana transfer
      </button>
      <small>Hanya transfer yang akan dimasukkan ke formulir rencana.</small>
    </section>
  );
}
