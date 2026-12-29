import { z } from "zod";
export const money = (n: number) =>
  (n < 0 ? "−" : "") + "Rp" + Math.abs(n).toLocaleString("id-ID");
export const today = () => {
  let d = new Date();
  return new Date(d.valueOf() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
export const day = (d: string, n = 0) =>
  new Date(Date.parse(d) + 86400000 * n).toISOString().slice(0, 10);
export const when = (d: string, long = false) =>
  new Date(d + "T12:00:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: long ? "long" : "short",
    year: long ? "numeric" : undefined,
  });
export const ledgers = ["Kebun", "Keluarga"] as const;
export type Side = (typeof ledgers)[number];
export const kinds = ["Pemasukan", "Pengeluaran", "Transfer"] as const;
export type Kind = (typeof kinds)[number];
const amount = z.number().int().min(0).max(999999999999);
const name = z.string().trim().min(1).max(70);
export const entry = z.object({
  id: name,
  type: z.enum(kinds),
  side: z.enum(ledgers),
  category: name,
  value: amount.positive(),
  date: z.iso.date(),
  note: z.string().max(150),
  status: z.enum(["Aktual", "Rencana", "Batal"]),
  plannedDate: z.iso.date().optional(),
  include: z.boolean(),
});
export type Entry = z.infer<typeof entry>;
export const schema = z
  .object({
    version: z.literal(1),
    label: name,
    opening: z.tuple([amount, amount]),
    items: z.array(entry).max(20000),
    categories: z.array(name).max(150),
    demo: z.boolean(),
    start: z.iso.date(),
  })
  .refine(
    (x) =>
      new Set(x.items.map((i) => i.id)).size === x.items.length &&
      x.items.reduce((s, i) => s + i.value, x.opening[0] + x.opening[1]) <=
        Number.MAX_SAFE_INTEGER,
  );
export type Book = z.infer<typeof schema>;
export type Pair = [number, number];
export const other = (s: Side) => (s === "Kebun" ? "Keluarga" : "Kebun");
export function apply(pair: Pair, t: Entry): Pair {
  const i = ledgers.indexOf(t.side),
    p: Pair = [...pair];
  p[i] += t.type === "Pemasukan" ? t.value : -t.value;
  if (t.type === "Transfer") p[1 - i] += t.value;
  return p;
}
export function balance(b: Book): Pair {
  return b.items.filter((t) => t.status === "Aktual").reduce(apply, b.opening);
}
export function project(
  b: Book,
  start: string,
  count: number,
  scenario = false,
) {
  let p = balance(b);
  const items = b.items
    .filter(
      (i) =>
        i.status === "Rencana" &&
        (i.type !== "Pemasukan" || (scenario && i.include)),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  let cursor = 0;
  return Array.from({ length: count }, (_, n) => {
    const date = day(start, n),
      events: Entry[] = [];
    while (cursor < items.length && items[cursor].date <= date) {
      const t = items[cursor++];
      p = apply(p, t);
      events.push(t);
    }
    return { date, p, events };
  });
}
export type Series = ReturnType<typeof project>;
export function gaps(rows: Series) {
  return ledgers
    .flatMap((side, i) => {
      const r = rows.find((r) => r.p[i] < 0);
      return r ? [{ side, date: r.date, value: -r.p[i] }] : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
export function book(demo = false, start = today()): Book {
  const b: Book = {
    label: demo ? "Kebun Contoh" : "Kebun Saya",
    demo,
    version: 1,
    start,
    opening: demo ? [1200000, 300000] : [0, 0],
    categories: [
      "Panen TBS",
      "Transportasi",
      "Pupuk",
      "Upah",
      "Pemeliharaan",
      "Pendidikan",
      "Pangan & gizi",
      "Kesehatan",
      "Rumah tangga",
      "Lainnya",
    ],
    items: [],
  };
  if (demo)
    b.items = [
      ["Transportasi", 900000, 1, "Angkut hasil panen"],
      ["Pendidikan", 300000, 2, "Biaya sekolah"],
      ["Pangan & gizi", 120000, 2, "Belanja bahan makanan"],
      ["Kesehatan", 80000, 2, "Biaya kesehatan"],
      ["Panen TBS", 2000000, 4, "Pembayaran panen TBS"],
    ].map(([category, value, n, note], i) => ({
      category: String(category),
      value: Number(value),
      date: day(start, Number(n)),
      note: String(note),
      side: i === 0 || i === 4 ? "Kebun" : "Keluarga",
      type: i === 4 ? "Pemasukan" : "Pengeluaran",
      id: "contoh-" + i,
      status: "Rencana",
      include: true,
    }));
  return b;
}
export function download(
  name: string,
  data: string,
  type = "application/json",
) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function csv(file: string, rows: (string | number)[][]) {
  download(
    file + ".csv",
    "\ufeff" +
      rows
        .map((r) =>
          r
            .map(
              (v) =>
                '"' +
                (typeof v === "string" && /^\s*[=+@-]/.test(v) ? "'" : "") +
                String(v).replaceAll('"', '""') +
                '"',
            )
            .join(","),
        )
        .join("\r\n"),
    "text/csv;charset=utf-8",
  );
}
