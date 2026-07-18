export function formatPKR(cents) {
  return `Rs. ${(cents / 100).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
}
