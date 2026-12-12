import { formatDate } from './format';

// No days-left count: alerts stay in the list after the item is renewed.
export function describeNotification({ item, threshold, itemExpiresAt }) {
  const name = item?.name ?? 'An archived item';
  if (threshold === 0) {
    return {
      title: `${name} has expired`,
      description: `It expired on ${formatDate(itemExpiresAt)}.`,
    };
  }
  return {
    title: `${name} expires within ${threshold} day${threshold === 1 ? '' : 's'}`,
    description: `Expires on ${formatDate(itemExpiresAt)}.`,
  };
}
