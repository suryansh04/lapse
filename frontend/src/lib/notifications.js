import { formatDate } from './format';
import { formatDaysLeft } from './itemStatus';

// Text for one alert. threshold 0 means the item has expired; otherwise it is the alert day.
export function describeNotification({ item, threshold, itemExpiresAt }) {
  const name = item?.name ?? 'An archived item';
  if (threshold === 0) {
    return {
      title: `${name} has expired`,
      description: `It expired on ${formatDate(itemExpiresAt)}.`,
    };
  }
  return {
    title: `${name} expires in ${threshold} day${threshold === 1 ? '' : 's'}`,
    description: `Expires on ${formatDate(itemExpiresAt)} · ${formatDaysLeft(threshold)}`,
  };
}
