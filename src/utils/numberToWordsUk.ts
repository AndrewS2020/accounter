/**
 * Converts a number (e.g. 12345.67) into Ukrainian words for invoices and acts.
 * Example: 12345.67 -> "Дванадцять тисяч триста сорок п'ять грн. 67 коп."
 */

const unitsFeminine = [
  "", "одна", "дві", "три", "чотири", "п'ять", "шість", "сім", "вісім", "дев'ять"
];

const unitsMasculine = [
  "", "один", "два", "три", "чотири", "п'ять", "шість", "сім", "вісім", "дев'ять"
];

const teens = [
  "десять", "одинадцять", "дванадцять", "тринадцять", "чотирнадцять",
  "п'ятнадцять", "шістнадцять", "сімнадцять", "вісімнадцять", "дев'ятнадцять"
];

const tens = [
  "", "", "двадцять", "тридцять", "сорок", "п'ятдесят", "шістдесят", "сімдесят", "вісімдесят", "дев'яносто"
];

const hundreds = [
  "", "сто", "двісті", "триста", "чотириста", "п'ятсот", "шістьсот", "сімсот", "вісімсот", "дев'ятсот"
];

function declension(count: number, one: string, two: string, five: string): string {
  const n = Math.abs(count) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return five;
  if (n1 > 1 && n1 < 5) return two;
  if (n1 === 1) return one;
  return five;
}

function tripletToWords(num: number, isFeminine: boolean): string {
  if (num === 0) return "";
  const h = Math.floor(num / 100);
  const remainder = num % 100;
  const t = Math.floor(remainder / 10);
  const u = remainder % 10;

  const parts: string[] = [];

  if (h > 0) parts.push(hundreds[h]);

  if (t === 1) {
    parts.push(teens[u]);
  } else {
    if (t > 1) parts.push(tens[t]);
    if (u > 0) {
      parts.push(isFeminine ? unitsFeminine[u] : unitsMasculine[u]);
    }
  }

  return parts.join(" ");
}

export function numberToWordsUk(amount: number): string {
  if (isNaN(amount) || amount === 0) {
    return "Нуль гривень 00 копійок";
  }

  const fixed = amount.toFixed(2);
  const [intPartStr, decPartStr] = fixed.split(".");
  const intPart = parseInt(intPartStr, 10);
  const decPart = parseInt(decPartStr, 10);

  if (intPart === 0) {
    const kopecksWord = declension(decPart, "копійка", "копійки", "копійок");
    return `Нуль гривень ${decPartStr} ${kopecksWord}`;
  }

  const millions = Math.floor(intPart / 1000000);
  const thousands = Math.floor((intPart % 1000000) / 1000);
  const units = intPart % 1000;

  const parts: string[] = [];

  if (millions > 0) {
    const mWords = tripletToWords(millions, false);
    const mDecl = declension(millions, "мільйон", "мільйони", "мільйонів");
    parts.push(`${mWords} ${mDecl}`);
  }

  if (thousands > 0) {
    const tWords = tripletToWords(thousands, true);
    const tDecl = declension(thousands, "тисяча", "тисячі", "тисяч");
    parts.push(`${tWords} ${tDecl}`);
  }

  if (units > 0) {
    const uWords = tripletToWords(units, true);
    parts.push(uWords);
  }

  const resultWords = parts.join(" ").trim();
  const hryvniaDecl = declension(intPart, "гривня", "гривні", "гривень");
  const kopecksDecl = declension(decPart, "копійка", "копійки", "копійок");

  // Capitalize first letter
  const capitalized = resultWords.charAt(0).toUpperCase() + resultWords.slice(1);

  return `${capitalized} ${hryvniaDecl} ${decPartStr} ${kopecksDecl}`;
}

export function formatCurrencyUk(amount: number): string {
  if (isNaN(amount)) return "0,00 грн";
  // Format as 12 345,67 грн
  const formatted = amount.toFixed(2).replace(".", ",");
  const parts = formatted.split(",");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${parts.join(",")} грн`;
}
