import { formatDate } from './format';

// Text for one alert. threshold 0 means the item has expired; otherwise it is the alert level
// reached ("within 7 days": an item added 3 days before expiry gets the 7-day alert).
// No "days left" here: the alert stays in the list after the item is renewed.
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
