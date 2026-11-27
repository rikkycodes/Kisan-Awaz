import { describe, it, expect } from "vitest";
import { compare, extract } from "./logic";
describe("compare", () => {
  it("1500 x 40 -> red, 18500 extra at Pimpalgaon", () => {
    const r = compare(1500, 40);
    expect(r.best.name).toBe("Pimpalgaon");
    expect(r.total).toBe(18500);
    expect(r.verdict).toBe("red");
  });
  it("amber and green bands", () => {
    expect(compare(1900, 10).verdict).toBe("amber");
    expect(compare(1950, 10).verdict).toBe("green");
  });
});
describe("extract", () => {
  it("Marathi number words", () => {
    expect(extract("Vyapari pandhra she deto, chalis kwintal kanda aahe")).toEqual({ qty: 40, offer: 1500 });
  });
  it("spelling variants and digits", () => {
    expect(extract("paandhra shey")).toEqual({ qty: undefined, offer: undefined });
    expect(extract("offer 1,500 rupaye 40 quintal")).toEqual({ qty: 40, offer: 1500 });
  });
  it("Devanagari numerals", () => {
    expect(extract("१५०० रुपये ४० क्विंटल")).toEqual({ qty: 40, offer: 1500 });
  });
});
