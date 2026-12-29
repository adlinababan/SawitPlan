import { test, expect } from "@playwright/test";
test("H1 • offline write, restart, edit and reverse transfer", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(page.getByText("Siap offline", { exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Transfer", exact: true }).click();
  await page.getByLabel("Nominal").fill("200000");
  await page.getByText("Simpan catatan").click();
  await expect(page.locator(".balances")).toContainText("Rp1.000.000");
  await expect(page.locator(".balances")).toContainText("Rp500.000");
  await page.close();
  const other = await context.newPage();
  await other.goto("/");
  await expect(other.locator(".balances")).toContainText("Rp500.000");
  await other.locator(".balances button").first().click();
  await other.locator(".rowbutton").first().click();
  await other.getByLabel("Nominal").fill("210000");
  await other.getByText("Simpan catatan").click();
  await expect(other.locator(".stats")).toContainText("Rp510.000");
  await other.locator(".rowbutton").first().click();
  other.once("dialog", (d) => d.accept());
  await other.getByText("Batalkan catatan").click();
  await expect(other.locator(".stats")).toContainText("Rp1.200.000");
  await expect(other.locator(".stats")).toContainText("Rp300.000");
});
test("IV.D • projected shortfall resolved by transfer and settlement counted once", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".warning")).toContainText("Rp200.000");
  await page.getByText("Lihat rencana").click();
  await page.locator(".warning button").click();
  await page.getByText("Simpan rencana").click();
  await expect(page.locator(".good")).toBeVisible();
  await page.getByText("Dengan estimasi").click();
  await expect(page.locator("tbody tr").last()).toContainText("Rp2.100.000");
  await page.getByText("Angkut hasil panen").click();
  await page.getByText("Realisasikan hari ini").click();
  await expect(page.locator("tbody tr").last()).toContainText("Rp2.100.000");
});
test("personal setup, encrypted backup, restore and device lock", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Mulai buku saya").click();
  await page.getByLabel("Saldo awal Kebun").fill("900000");
  await page.getByText("Simpan buku kas").click();
  await expect(page.locator(".total")).toContainText("Rp900.000");
  await page.getByLabel("Buka cadangan").click();
  await page
    .getByLabel("Frasa sandi untuk enkripsi")
    .fill("ini contoh kunci uji");
  const f = page.waitForEvent("download");
  await page.getByText("Unduh cadangan").click();
  const file = await (await f).path();
  await page.locator("aside").getByText("Beranda").click();
  await page.locator(".quick button").first().click();
  await page.getByLabel("Nominal").fill("100000");
  await page.getByText("Simpan catatan").click();
  await expect(page.locator(".total")).toContainText("Rp1.000.000");
  await page.getByLabel("Buka cadangan").click();
  await page
    .getByLabel("Frasa sandi untuk enkripsi")
    .fill("ini contoh kunci uji");
  page.once("dialog", (d) => d.accept());
  await page.locator("input[type=file]").setInputFiles(file);
  await expect(page.getByText("Data berhasil dipulihkan.")).toBeVisible();
  await page.getByText("Aktifkan kunci lokal").click();
  await page.getByText("Kunci sekarang").click();
  await page.getByLabel("Frasa sandi perangkat").fill("ini contoh kunci uji");
  await page.getByText("Buka buku kas").click();
  await expect(page.locator(".total")).toContainText("Rp900.000");
});
test("layout desktop and mobile", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero")).toBeVisible();
  for (const width of [1400, 390, 320]) {
    await page.setViewportSize({ width, height: 980 });
    expect(
      await page.locator("body").evaluate((el) => el.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: "test-results/home-" + width + ".png",
      fullPage: true,
    });
  }
  await page.getByRole("button", { name: "Lainnya" }).click();
  await page.locator("aside").getByText("Mode riset").click();
  await page.getByLabel("Kode peserta").fill("P001");
  await page.getByLabel("Hipotesis").selectOption("3");
  await page.getByLabel("Kondisi").selectOption("1");
  await page.getByRole("button", { name: "Mulai sesi" }).click();
  await page
    .getByRole("combobox", { name: "Kas", exact: true })
    .selectOption("Keluarga");
  await page.getByLabel("Tanggal", { exact: true }).fill("2026-12-03");
  await page.getByLabel("Besar kekurangan").fill("200000");
  await page.getByText("Kirim jawaban").click();
  await expect(page.getByText(/1 sesi tersimpan/)).toBeVisible();
});
test("H1 research • outage comparison and restart verification", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(page.getByText("Siap offline", { exact: true })).toBeVisible();
  await page.locator("aside").getByText("Mode riset").click();
  await context.setOffline(true);
  for (const mode of ["0", "1"]) {
    await page.getByLabel("Kode peserta").fill("P001");
    await page.getByLabel("Kondisi").selectOption(mode);
    await page.getByRole("button", { name: "Mulai sesi" }).click();
    await page.getByLabel("Biaya angkut").fill("900000");
    await page.getByText("Kirim jawaban").click();
    if (mode === "1") await page.getByText("Simpan verifikasi").click();
    await expect(
      page.getByText(new RegExp(+mode + 1 + " sesi tersimpan")),
    ).toBeVisible();
  }
});
test("simulate payment delay and transfer without changing actual funds", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Lihat rencana").click();
  await page.getByLabel("Nominal ke kas").fill("200000");
  await expect(page.locator(".simulation")).toContainText("Rp2.100.000");
  await page.getByLabel("Panen terlambat").selectOption("7");
  await expect(page.locator(".simulation")).toContainText("Rp100.000");
  await expect(page.locator(".warning")).toContainText("Rp200.000");
  await page.locator("aside").getByText("Beranda").click();
  await expect(page.locator(".total")).toContainText("Rp1.500.000");
});
