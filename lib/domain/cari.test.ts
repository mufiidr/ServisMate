import { expect, it } from "vitest";
import { cocokCari } from "./pekerjaan";

it("mencari pekerjaan per kata di pelanggan, perangkat, dan merek", () => {
  const andi = { pelanggan: "Andi", perangkat: "HP", merek_tipe: "Oppo A5" };
  expect(cocokCari(andi, "andi hp")).toBe(true);
  expect(cocokCari(andi, "OPPO")).toBe(true);
  expect(cocokCari(andi, "")).toBe(true);
  expect(cocokCari({ pelanggan: "Bu Rina", perangkat: "TV" }, "andi hp")).toBe(false);
  expect(cocokCari(andi, "andi tv")).toBe(false);
});
