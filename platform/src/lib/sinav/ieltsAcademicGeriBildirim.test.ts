import { describe, expect, it } from "vitest";
import { akademikYukle } from "./ieltsAcademic";
import { AkademikIstekSema, akademikKomut } from "./ieltsAcademicGeriBildirim";

describe("IELTS Academic geri bildirim istemi", () => {
  it("Task 1 isteminde grafik verisi, genel bakış/veri alanları ve yorum yasağı var", async () => {
    const v = await akademikYukle();
    const d = v.dosyalar[0]!;
    const k = akademikKomut(d, { sinav: "ielts", tur: "academic", dosya: 1, gorev: "yaz", metin: "Overall, x." });
    expect(k.kullanici).toContain(JSON.stringify(d.gorev.yaz.grafik));
    expect(k.sistem).toContain("genel_bakis");
    expect(k.sistem).toContain("yorum_var");
    expect(k.sistem).toContain("Task 1'de neden ve görüş yazılmaz.");
  });

  it("Task 2 isteminde grafik alanları yok; kişisel bilgi maskelenir", async () => {
    const v = await akademikYukle();
    const d = v.dosyalar[1]!;
    const k = akademikKomut(d, {
      sinav: "ielts",
      tur: "academic",
      dosya: 2,
      gorev: "yaz",
      metin: "Write to me at ali@example.com please.",
    });
    expect(k.sistem).not.toContain("yorum_var");
    expect(k.kullanici).not.toContain("ali@example.com");
  });

  it("istek şeması türü ve sınırları denetler", () => {
    expect(AkademikIstekSema.safeParse({ sinav: "ielts", tur: "gt", dosya: 1, gorev: "yaz", metin: "x" }).success).toBe(
      false,
    );
    expect(
      AkademikIstekSema.safeParse({ sinav: "ielts", tur: "academic", dosya: 1, gorev: "yaz", metin: "x".repeat(3001) })
        .success,
    ).toBe(false);
  });
});
