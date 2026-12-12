import { describe, expect, it } from 'vitest';
import { fieldErrorsFrom } from '../formErrors';

describe('fieldErrorsFrom', () => {
  it('maps API validation details to form field names', () => {
    const error = {
      code: 'VALIDATION_ERROR',
      details: [
        { field: 'body.name', message: 'Too short' },
        { field: 'body.autoCheck.enabled', message: 'Not allowed' },
      ],
    };
    expect(fieldErrorsFrom(error)).toEqual({
      name: 'Too short',
      'autoCheck.enabled': 'Not allowed',
    });
  });

  it('returns no field errors for other errors', () => {
    expect(fieldErrorsFrom({ code: 'DUPLICATE_ITEM', details: [] })).toEqual({});
    expect(fieldErrorsFrom(null)).toEqual({});
  });
});
