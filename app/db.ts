import Dexie, { type Table } from "dexie";
import { book, schema, type Book } from "./ledger";
import { z } from "zod";
class Database extends Dexie {
  store!: Table<{ id: string; version: number; value: unknown }, string>;
  constructor() {
    super("SawitPlan");
    this.version(1).stores({ store: "id" });
  }
}
export const db = new Database();
const envelope = z.object({
  format: z.literal("sp1"),
  salt: z.string(),
  iv: z.string(),
  data: z.string(),
});
type Encrypted = z.infer<typeof envelope>;
export const locked = (v: unknown): v is Encrypted =>
  envelope.safeParse(v).success;
const enc = new TextEncoder();
const base64 = (bytes: Uint8Array) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.slice(i, i + 8192));
  return btoa(s);
};
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function key(pass: string, salt: string) {
  const material = await crypto.subtle.importKey(
    "raw",
    enc.encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", iterations: 600000, salt: bytes(salt), hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function seal(b: Book, pass: string) {
  if (!pass) return b;
  const salt = base64(crypto.getRandomValues(new Uint8Array(16))),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await key(pass, salt),
    enc.encode(JSON.stringify(b)),
  );
  return {
    format: "sp1",
    iv: base64(iv),
    salt,
    data: base64(new Uint8Array(data)),
  };
}
export async function openBook(v: unknown, pass = "") {
  if (locked(v)) {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes(v.iv) },
      await key(pass, v.salt),
      bytes(v.data),
    );
    return schema.parse(JSON.parse(new TextDecoder().decode(plain)));
  }
  return schema.parse(v);
}
export async function load() {
  const r = await db.store.get("active");
  return r || { id: "active", version: 0, value: book(true) };
}
export async function write(b: Book, pass: string, revision: number) {
  const value = await seal(schema.parse(b), pass);
  await db.transaction("rw", db.store, async () => {
    const prev = await db.store.get("active");
    if ((prev?.version ?? 0) !== revision)
      throw new Error(
        "Data berubah di tab lain. Muat ulang sebelum menyimpan.",
      );
    await db.store.put({ id: "active", version: revision + 1, value });
  });
}
