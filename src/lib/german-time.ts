const NUM = ["null","eins","zwei","drei","vier","fünf","sechs","sieben","acht","neun","zehn","elf","zwölf","dreizehn","vierzehn","fünfzehn","sechzehn","siebzehn","achtzehn","neunzehn","zwanzig"];
const TENS: Record<number, string> = { 2: "zwanzig", 3: "dreißig", 4: "vierzig", 5: "fünfzig", 6: "sechzig", 7: "siebzig", 8: "achtzig", 9: "neunzig" };

/** German number word for 0–99. */
export function numberToGerman(n: number): string {
  if (n <= 20) return NUM[n]!;
  const t = Math.floor(n / 10), u = n % 10;
  if (n >= 100) return n === 100 ? "hundert" : String(n);
  if (u === 0) return TENS[t]!;
  return `${u === 1 ? "ein" : NUM[u]}und${TENS[t]}`;
}

const hourWord = (h: number) => (h % 12 === 1 ? "eins" : numberToGerman(h % 12 === 0 ? 12 : h % 12));

/** Colloquial spoken German time, e.g. 14:30 -> "halb drei". */
export function spokenTime(h: number, m: number): string {
  const next = h + 1;
  if (m === 0) return `${hourWord(h)} Uhr`.replace("eins Uhr", "ein Uhr");
  if (m === 15) return `Viertel nach ${hourWord(h)}`;
  if (m === 30) return `halb ${hourWord(next)}`;
  if (m === 45) return `Viertel vor ${hourWord(next)}`;
  if (m < 30) return `${numberToGerman(m)} nach ${hourWord(h)}`;
  return `${numberToGerman(60 - m)} vor ${hourWord(next)}`;
}

/** Official time, e.g. "vierzehn Uhr dreißig". */
export function officialTime(h: number, m: number): string {
  const hw = h === 1 ? "ein" : numberToGerman(h);
  return m === 0 ? `${hw} Uhr` : `${hw} Uhr ${numberToGerman(m)}`;
}
