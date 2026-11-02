import { describe, expect, it } from "vitest";
import { numberToGerman, spokenTime, officialTime } from "./german-time";

describe("german time", () => {
  it("numbers", () => {
    expect(numberToGerman(21)).toBe("einundzwanzig");
    expect(numberToGerman(37)).toBe("siebenunddreißig");
  });
  it("spoken", () => {
    expect(spokenTime(14, 30)).toBe("halb drei");
    expect(spokenTime(9, 15)).toBe("Viertel nach neun");
    expect(spokenTime(9, 45)).toBe("Viertel vor zehn");
    expect(spokenTime(13, 0)).toBe("ein Uhr");
  });
  it("official", () => expect(officialTime(14, 30)).toBe("vierzehn Uhr dreißig"));
});
