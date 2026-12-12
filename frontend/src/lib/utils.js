import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Joins class names and lets a later Tailwind class win over an earlier one,
// so a component's default `p-2` can be overridden by a caller's `p-4`.
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
