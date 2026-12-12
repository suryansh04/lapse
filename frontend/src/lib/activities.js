import { formatDate } from './format';

const FIELD_LABELS = {
  name: 'name',
  type: 'type',
  identifier: 'identifier',
  provider: 'provider',
  expiresAt: 'expiry date',
  owner: 'owner',
  alertDays: 'alert days',
  notes: 'notes',
  renewalUrl: 'renewal link',
  autoCheck: 'daily check',
};

// One sentence for each entry in the item history.
export function describeActivity({ action, changes }) {
  switch (action) {
    case 'created':
      return 'Added the item.';
    case 'renewed':
      return `Renewed it until ${formatDate(changes.expiresAt.to)}.${changes.note ? ` Note: ${changes.note}` : ''}`;
    case 'owner_changed':
      return changes.owner?.to ? 'Changed the owner.' : 'Removed the owner.';
    case 'archived':
      return 'Archived the item.';
    case 'restored':
      return 'Restored the item.';
    case 'auto_detected':
      return `The daily check found a new certificate, valid until ${formatDate(changes.expiresAt.to)}.`;
    case 'updated': {
      const fields = Object.keys(changes ?? {}).map((field) => FIELD_LABELS[field] ?? field);
      return fields.length ? `Changed the ${fields.join(', ')}.` : 'Changed the item.';
    }
    default:
      return 'Changed the item.';
  }
}
