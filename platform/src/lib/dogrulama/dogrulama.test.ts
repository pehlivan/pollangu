import { describe, expect, it } from "vitest";
import { adKontrol, epostaKontrol, meslekKontrol, profilKontrol, sifreKontrol, yasKontrol } from "./dogrulama";

describe("e-posta", () => {
  it("geçerli adresleri kabul eder, alan adını küçültür", () => {
    expect(epostaKontrol(" Ali.Veli+test@Gmail.COM ")).toEqual({ tamam: true, eposta: "Ali.Veli+test@gmail.com" });
    expect(epostaKontrol("a@okul.k12.tr")).toMatchObject({ tamam: true });
  });

  it("biçimi bozuk adresleri reddeder", () => {
    for (const e of [
      "",
      "ali",
      "ali@",
      "@gmail.com",
      "ali@gmail",
      "ali@@gmail.com",
      "a..b@gmail.com",
      ".a@x.com",
      "a@-x.com",
      "a b@x.com",
      "a@x.c",
    ]) {
      expect(epostaKontrol(e).tamam, e).toBe(false);
    }
  });

  it("bilinen yazım hatalarında doğrusunu önerir", () => {
    expect(epostaKontrol("in@gm.com")).toMatchObject({ tamam: false, oneri: "in@gmail.com" });
    expect(epostaKontrol("ali@hotmial.com")).toMatchObject({ tamam: false, oneri: "ali@hotmail.com" });
  });
});

describe("şifre", () => {
  it("uzunluk, harf+rakam ve e-posta adı kuralını uygular", () => {
    expect(sifreKontrol("abc123")).toMatch(/en az 8/);
    expect(sifreKontrol("abcdefgh")).toMatch(/harf ve bir rakam/);
    expect(sifreKontrol("12345678")).toMatch(/harf ve bir rakam/);
    expect(sifreKontrol(" abcd1234")).toMatch(/boşluk/);
    expect(sifreKontrol("mustafa2026", "mustafa@gmail.com")).toMatch(/e-posta adını/);
    expect(sifreKontrol("çiçek2026bahçe", "ali@gmail.com")).toBeNull();
  });
});

describe("profil", () => {
  it("kullanıcı adı", () => {
    expect(adKontrol("Ayşe")).toBeNull();
    expect(adKontrol("ali_42")).toBeNull();
    expect(adKontrol("")).toMatch(/yaz/);
    expect(adKontrol("f")).toMatch(/en az 2/);
    expect(adKontrol("1234")).toMatch(/en az bir harf/);
    expect(adKontrol("<script>")).toMatch(/yalnızca/);
    expect(adKontrol("a".repeat(25))).toMatch(/en fazla/);
  });

  it("yaş yalnızca makul bir tam sayı", () => {
    expect(yasKontrol("")).toBeNull();
    expect(yasKontrol("22")).toBeNull();
    for (const a of ["yirmi", "22a", "2.5", "-3", "1e2"]) expect(yasKontrol(a), a).toMatch(/rakamla/);
    expect(yasKontrol("13")).toBeNull();
    expect(yasKontrol("2")).toMatch(/13 yaş ve üzeri/);
    expect(yasKontrol("12")).toMatch(/13 yaşından küçüksen/);
    expect(yasKontrol("130")).toMatch(/arasında/);
  });

  it("meslekte rakam ve tuhaf karakter olmaz", () => {
    expect(meslekKontrol("")).toBeNull();
    expect(meslekKontrol("Öğretmen")).toBeNull();
    expect(meslekKontrol("Yazılım mühendisi")).toBeNull();
    expect(meslekKontrol("11")).toMatch(/rakam/);
    expect(meslekKontrol("doktor2")).toMatch(/rakam/);
    expect(meslekKontrol("x")).toMatch(/en az 2/);
    expect(meslekKontrol("<b>")).toMatch(/yalnızca/);
  });

  it("geçerli profili temizleyip döner, hataları alan alan verir", () => {
    expect(profilKontrol({ u: "  Ayşe   Nur ", a: " 017 ", j: " Öğrenci " })).toEqual({
      tamam: true,
      profil: { u: "Ayşe Nur", a: "17", j: "Öğrenci" },
    });
    expect(profilKontrol({ u: "Ali" })).toEqual({ tamam: true, profil: { u: "Ali" } });
    const r = profilKontrol({ u: "ff", a: "yaş", j: "11" });
    expect(r).toMatchObject({ tamam: false, hatalar: { a: expect.any(String), j: expect.any(String) } });
    expect(r.tamam === false && r.hatalar.u).toBeFalsy();
  });
});
