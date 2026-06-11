export const CURRENCY_SYMBOLS = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

export function renderAmount(amt, currency) {
  const sym = currency ? (CURRENCY_SYMBOLS[currency] || currency) : '';
  const num = Number(amt) || 0;
  return `${sym}${num.toFixed(2)}`;
}