import { describe, expect, it } from "vitest";
import { paketIskeleti } from "./ozet";
import { PAKETLER } from "./paketler";

const paket = PAKETLER["tr>en"]!;

describe("paket iskeleti", () => {
  const iskelet = paketIskeleti(paket);
  it("çevirileri içermez, belirgin şekilde küçüktür", () => {
    expect(JSON.stringify(iskelet)).not.toContain("ceviri");
    expect(JSON.stringify(iskelet).length).toBeLessThan(JSON.stringify(paket).length / 2);
  });
  it("kalıp ve kelime sırası pakettekiyle aynı (ilerleme anahtarları değişmez)", () => {
    paket.seviyeler.forEach((s, sv) =>
      s.kaliplar.forEach((k, ki) => {
        const ik = iskelet.seviyeler[sv]!.kaliplar[ki]!;
        expect([ik.grup, ik.kalip]).toEqual([k.grup, k.kalip]);
        expect(ik.ogeler.map((o) => o.kelime)).toEqual(k.ogeler.map((o) => o.kelime));
      }),
    );
  });
});
