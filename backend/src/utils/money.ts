export function formatGhs(pesewas: number): string {
  return `GHS ${(pesewas / 100).toFixed(2)}`;
}

export function toPesewas(ghs: number): number {
  return Math.round(ghs * 100);
}
