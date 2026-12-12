import { describe, expect, it } from "vitest";
import trAr from "../../../icerik/tr-ar.json";
import trRu from "../../../icerik/tr-ru.json";
import { fizikselHarf, klavyeDuzeni } from "./ekranKlavyesi";

const tus = (code: string, key: string, shiftKey = false) => ({
  code,
  key,
  shiftKey,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
});

describe("ekran klavyesi", () => {
  it("yalnız Latin dışı alfabeli dillerde var", () => {
    expect(klavyeDuzeni("ar")).toBeDefined();
    expect(klavyeDuzeni("ru")).toBeDefined();
    for (const d of ["en", "es", "de", "fr", "it"]) expect(klavyeDuzeni(d)).toBeUndefined();
  });

  it("Rusça: 33 harfin hepsi ekranda ve bilgisayar klavyesinde", () => {
    const d = klavyeDuzeni("ru")!;
    const ekran = new Set(d.satirlar.flat());
    const fiziksel = new Set(Object.values(d.fiziksel));
    const alfabe = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя";
    expect(ekran.size).toBe(33);
    for (const h of alfabe) {
      expect(ekran.has(h), h).toBe(true);
      expect(fiziksel.has(h), h).toBe(true);
    }
  });

  it("Arapça: kurstaki her cümlenin harfleri (harekesiz) ekran klavyesinde var", () => {
    const d = klavyeDuzeni("ar")!;
    const ekran = new Set(d.satirlar.flat());
    const eksik = new Set<string>();
    for (const sv of trAr.seviyeler)
      for (const k of sv.kaliplar)
        for (const o of k.ogeler as { kelime: string; tam?: string }[])
          for (const metin of [o.kelime, o.tam ?? ""])
            for (const h of metin.normalize("NFC").replace(/[ً-ْٰـ]/g, ""))
              if (/\p{L}/u.test(h) && !ekran.has(h)) eksik.add(h);
    expect([...eksik]).toEqual([]);
  });

  it("Rusça: kurstaki her cümlenin harfleri (vurgusuz) ekran klavyesinde var", () => {
    const ekran = new Set(klavyeDuzeni("ru")!.satirlar.flat());
    const eksik = new Set<string>();
    for (const sv of trRu.seviyeler)
      for (const k of sv.kaliplar)
        for (const o of k.ogeler)
          for (const h of `${k.kalip} ${o.kelime}`
            .toLowerCase()
            .normalize("NFD")
            .replace(/\u0301/g, "")
            .normalize("NFC"))
            if (/\p{L}/u.test(h) && !ekran.has(h)) eksik.add(h);
    expect([...eksik]).toEqual([]);
  });

  it("Arapça: 28 harf ve hemzeli biçimler bilgisayar klavyesinden yazılabilir", () => {
    const d = klavyeDuzeni("ar")!;
    const yazilan = new Set([...Object.values(d.fiziksel), ...Object.values(d.shift ?? {})]);
    for (const h of d.satirlar.flat()) expect(yazilan.has(h), h).toBe(true);
  });

  it("bilgisayar tuşu: Latin tuş hedef harfi yazar, Arapça/Kiril tuş ve kısayollar olduğu gibi kalır", () => {
    const ru = klavyeDuzeni("ru")!;
    const ar = klavyeDuzeni("ar")!;
    expect(fizikselHarf(ru, tus("KeyF", "f"))).toBe("а");
    expect(fizikselHarf(ru, tus("KeyF", "F", true))).toBe("а");
    expect(fizikselHarf(ru, tus("KeyF", "а"))).toBeUndefined();
    expect(fizikselHarf(ar, tus("KeyF", "f"))).toBe("ب");
    expect(fizikselHarf(ar, tus("KeyH", "H", true))).toBe("أ");
    expect(fizikselHarf(ar, tus("KeyF", "ب"))).toBeUndefined();
    expect(fizikselHarf(ar, { ...tus("KeyC", "c"), ctrlKey: true })).toBeUndefined();
    expect(fizikselHarf(ar, tus("Space", " "))).toBeUndefined();
    expect(fizikselHarf(ar, tus("Enter", "Enter"))).toBeUndefined();
  });
});
