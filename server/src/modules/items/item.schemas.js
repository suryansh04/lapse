import { z } from 'zod';
import { objectIdSchema } from '../../utils/objectIdSchema.js';
import { pageQueryFields } from '../../utils/pagination.js';
import { ITEM_TYPES } from './item.model.js';
import { ITEM_STATUSES } from './item.status.js';

const END_OF_DAY_UTC = 'T23:59:59.999Z';

// A date without a time means "the whole day", so it is stored as the end of that day in UTC.
// Otherwise an item due on 15 Dec would show as expired on the morning of 15 Dec.
export const expiresAtSchema = z
  .union([z.iso.date(), z.iso.datetime({ offset: true })])
  .transform((value) => new Date(value.length === 10 ? `${value}${END_OF_DAY_UTC}` : value));

const alertDaysSchema = z
  .array(z.number().int().min(1).max(365))
  .min(1)
  .max(5)
  .refine((days) => new Set(days).size === days.length, 'alertDays must not repeat a value')
  .transform((days) => [...days].sort((a, b) => b - a));

const itemFields = {
  name: z.string().trim().min(1).max(120),
  type: z.enum(ITEM_TYPES),
  identifier: z.string().trim().min(1).max(253).nullable(),
  provider: z.string().trim().min(1).max(80).nullable(),
  expiresAt: expiresAtSchema,
  owner: objectIdSchema.nullable(),
  alertDays: alertDaysSchema,
  notes: z.string().trim().max(1000).nullable(),
  renewalUrl: z
    .url({ protocol: /^https?$/ })
    .max(2048)
    .nullable(),
  autoCheck: z.strictObject({ enabled: z.boolean() }),
};

export const createItemSchema = z.strictObject({
  ...itemFields,
  identifier: itemFields.identifier.optional(),
  provider: itemFields.provider.optional(),
  owner: itemFields.owner.optional(),
  alertDays: itemFields.alertDays.optional(),
  notes: itemFields.notes.optional(),
  renewalUrl: itemFields.renewalUrl.optional(),
  autoCheck: itemFields.autoCheck.optional(),
});

export const updateItemSchema = z
  .strictObject({
    ...Object.fromEntries(
      Object.entries(itemFields).map(([key, schema]) => [key, schema.optional()]),
    ),
    // Only a restore is allowed here; archiving is DELETE.
    archived: z.literal(false).optional(),
  })
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field')
  .refine(
    (body) => body.archived === undefined || Object.keys(body).length === 1,
    'Send archived: false on its own to restore an item',
  );

export const createRenewalSchema = z.strictObject({
  newExpiresAt: expiresAtSchema,
  note: z.string().trim().max(500).optional(),
});

const commaSeparated = (allowedValues) =>
  z
    .string()
    .transform((value) => [...new Set(value.split(',').map((part) => part.trim()))])
    .pipe(z.array(z.enum(allowedValues)).min(1));

const booleanString = z.enum(['true', 'false']).transform((value) => value === 'true');

const startOfDay = (date) => new Date(`${date}T00:00:00.000Z`);
const endOfDay = (date) => new Date(`${date}${END_OF_DAY_UTC}`);

export const ITEM_SORT_FIELDS = ['expiresAt', 'name', 'createdAt'];

export const listItemsQuerySchema = z.strictObject({
  ...pageQueryFields,
  sort: z.enum(ITEM_SORT_FIELDS.flatMap((field) => [field, `-${field}`])).default('expiresAt'),
  type: commaSeparated(ITEM_TYPES).optional(),
  status: commaSeparated(ITEM_STATUSES).optional(),
  owner: z.union([z.literal('me'), z.literal('unowned'), objectIdSchema]).optional(),
  q: z.string().trim().min(1).max(100).optional(),
  expiresAfter: z.iso.date().transform(startOfDay).optional(),
  expiresBefore: z.iso.date().transform(endOfDay).optional(),
  includeArchived: booleanString.default(false),
});

export const itemIdParamsSchema = z.strictObject({ itemId: objectIdSchema });
