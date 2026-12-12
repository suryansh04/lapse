export const PAGE_SIZE = 20;

export function pageItemsFor(current, total) {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);
  if (current <= 2 || current >= total - 1) return [1, 2, 'gap', total - 1, total];
  return [1, 'gap', current, 'gap', total];
}
