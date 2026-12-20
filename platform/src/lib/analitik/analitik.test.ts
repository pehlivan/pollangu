import { describe, expect, it } from "vitest";
import { analitikSuz } from "./analitik";

const sayfa = (url: string) => ({ type: "pageview" as const, url });

describe("analitikSuz", () => {
  it("tanıtım ve uygulama sayfalarını yalnız yoluyla gönderir", () => {
    expect(analitikSuz(sayfa("https://pollangu.com/"))?.url).toBe("https://pollangu.com/");
    expect(analitikSuz(sayfa("https://pollangu.com/app?ozet=hafta#x"))?.url).toBe("https://pollangu.com/app");
    expect(analitikSuz(sayfa("https://pollangu.com/ingilizce/kaliplar/a-b?dil=en"))?.url).toBe(
      "https://pollangu.com/ingilizce/kaliplar/a-b",
    );
  });

  it("admin sayfalarını (uid içerebilir) hiç göndermez", () => {
    expect(analitikSuz(sayfa("https://pollangu.com/admin"))).toBeNull();
    expect(analitikSuz(sayfa("https://pollangu.com/admin/kullanicilar/abc123"))).toBeNull();
    expect(analitikSuz(sayfa("https://pollangu.com/adminler"))).not.toBeNull();
  });

  it("özel olayları ve bozuk adresleri göndermez", () => {
    expect(analitikSuz({ type: "event", url: "https://pollangu.com/app" })).toBeNull();
    expect(analitikSuz(sayfa("bozuk"))).toBeNull();
  });
});
