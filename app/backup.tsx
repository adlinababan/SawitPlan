import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { Cloud, Download, LockKeyhole, Upload } from "lucide-react";
import { Book, download, today } from "./ledger";
import { seal, openBook, locked } from "./db";
import type { Save } from "./forms";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const client =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: false, detectSessionInUrl: false },
      })
    : null;
const table = "sawitplan_backups";
export function Backup({
  b,
  save,
  secured,
  lock,
}: {
  b: Book;
  save: Save;
  secured: boolean;
  lock: () => void;
}) {
  const [phrase, secret] = useState(""),
    [email, mail] = useState(""),
    [pwd, password] = useState(""),
    [user, account] = useState(""),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  const [list, show] = useState<{ id: string; created_at: string }[]>([]);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(
        e instanceof Error && e.message.length < 180
          ? e.message
          : "Gagal memproses. Periksa koneksi, berkas, dan frasa sandi.",
      );
    } finally {
      wait(false);
    }
  }
  async function refresh() {
    if (!client) return;
    const { data, error } = await client
      .from(table)
      .select("id,created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    show(data || []);
  }
  useEffect(() => {
    if (!client) return;
    const sub = client.auth.onAuthStateChange((_, s) =>
      account(s?.user.email || ""),
    );
    return () => sub.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (user) void run(refresh);
    else show([]);
  }, [user]);
  async function pack() {
    if (phrase.length < 10)
      throw new Error("Isi frasa sandi minimal 10 karakter.");
    return seal(b, phrase);
  }
  async function restore(raw: unknown) {
    let parsed: Book;
    try {
      if (!locked(raw)) throw Error();
      parsed = await openBook(raw, phrase);
    } catch {
      throw new Error("Berkas tidak valid atau frasa sandi salah.");
    }
    if (
      confirm(
        "Pulihkan " +
          parsed.label +
          " (" +
          parsed.items.length +
          " catatan)? Data aktif akan diganti. Pastikan sudah dicadangkan.",
      )
    ) {
      if (await save(parsed, "Data dipulihkan"))
        say("Data berhasil dipulihkan.");
    }
  }
  async function login(register: boolean) {
    if (!client) return;
    const { data, error } = register
      ? await client.auth.signUp({
          email,
          password: pwd,
          options: { emailRedirectTo: location.origin },
        })
      : await client.auth.signInWithPassword({ email, password: pwd });
    if (error) throw new Error(error.message);
    password("");
    if (!data.session)
      say("Periksa email untuk konfirmasi akun, lalu masuk di sini.");
  }
  return (
    <div className="columns">
      <section>
        <h2>
          <LockKeyhole />
          Privasi perangkat
        </h2>
        <p>
          Buku kas tersimpan di browser ini. Cadangkan sebelum menghapus data
          situs atau mengganti perangkat.
        </p>
        <label>
          Frasa sandi untuk enkripsi
          <input
            type="password"
            autoComplete="new-password"
            placeholder="Minimal 10 karakter"
            value={phrase}
            onChange={(e) => secret(e.target.value)}
          />
        </label>
        <p>
          Simpan frasa ini di tempat aman. Gunakan frasa yang sama saat
          memulihkan cadangan. Jika hilang, data terenkripsi tidak dapat dibuka.
        </p>
        <div className="actions">
          <button
            className="primary"
            disabled={busy || phrase.length < 10}
            onClick={() =>
              run(async () => {
                if (await save(b, "Kunci perangkat disimpan", phrase)) {
                  secret("");
                  say(
                    "Perangkat akan meminta frasa sandi saat dibuka kembali.",
                  );
                }
              })
            }
          >
            {secured ? "Ganti kunci lokal" : "Aktifkan kunci lokal"}
          </button>
          {secured && (
            <button className="outline" onClick={lock}>
              Kunci sekarang
            </button>
          )}
        </div>
        <hr />
        <h2>Cadangan berkas</h2>
        <button
          className="outline full"
          disabled={busy}
          onClick={() =>
            run(async () => {
              download(
                "SawitPlan-" + today() + ".json",
                JSON.stringify(await pack()),
              );
              say("Unduhan cadangan terenkripsi dimulai.");
            })
          }
        >
          <Download />
          Unduh cadangan
        </button>
        <label className="outline">
          <Upload />
          Pulihkan dari berkas
          <input
            hidden
            type="file"
            accept=".json"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f)
                void run(async () => {
                  if (f.size > 15000000)
                    throw new Error("Berkas terlalu besar.");
                  await restore(JSON.parse(await f.text()));
                });
            }}
          />
        </label>
      </section>
      <section>
        <h2>
          <Cloud />
          Cadangan Supabase
        </h2>
        <p>
          Cadangan manual memerlukan internet dan frasa sandi di bagian privasi.
          Data hanya dikirim saat Anda memilih mencadangkan. Sesi akun berakhir
          saat halaman dimuat ulang.
        </p>
        {!client ? (
          <p>Konfigurasi Supabase belum tersedia.</p>
        ) : user ? (
          <>
            <b>{user}</b>
            <div className="actions">
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const { error } = await client
                      .from(table)
                      .insert({ payload: await pack() });
                    if (error) throw new Error(error.message);
                    await refresh();
                    say("Cadangan cloud tersimpan.");
                  })
                }
              >
                Cadangkan sekarang
              </button>
              <button
                disabled={busy}
                className="outline"
                onClick={() =>
                  run(async () => {
                    await client.auth.signOut({ scope: "local" });
                    account("");
                  })
                }
              >
                Keluar
              </button>
            </div>
            <h3>Riwayat terbaru</h3>
            {!list.length && <p>Belum ada cadangan.</p>}
            {list.map((r) => (
              <div className="line wrap spread item" key={r.id}>
                <small>{new Date(r.created_at).toLocaleString("id-ID")}</small>
                <button
                  className="link"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const { data, error } = await client
                        .from(table)
                        .select("payload")
                        .eq("id", r.id)
                        .single();
                      if (error) throw new Error(error.message);
                      await restore(data.payload);
                    })
                  }
                >
                  Pulihkan
                </button>
                <button
                  className="danger"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      if (confirm("Hapus permanen cadangan ini?")) {
                        const { error } = await client
                          .from(table)
                          .delete()
                          .eq("id", r.id);
                        if (error) throw new Error(error.message);
                        await refresh();
                      }
                    })
                  }
                >
                  Hapus
                </button>
              </div>
            ))}
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(() => login(false));
            }}
          >
            <label>
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => mail(e.target.value)}
              />
            </label>
            <label>
              Kata sandi akun
              <input
                type="password"
                autoComplete="current-password"
                minLength={8}
                required
                value={pwd}
                onChange={(e) => password(e.target.value)}
              />
            </label>
            <div className="actions">
              <button className="primary" disabled={busy}>
                Masuk
              </button>
              <button
                className="outline"
                disabled={busy || !email || pwd.length < 8}
                type="button"
                onClick={() => run(() => login(true))}
              >
                Buat akun
              </button>
            </div>
          </form>
        )}
      </section>
      {(msg || busy) && (
        <button className="notice" role="status" onClick={() => say("")}>
          {busy ? "Memproses…" : msg}
        </button>
      )}
    </div>
  );
}
