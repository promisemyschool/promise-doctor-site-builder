import { friendlyValidationError } from './friendly-validation';

describe('friendlyValidationError', () => {
  it('replaces developer wording', () => {
    const res = friendlyValidationError([
      { property: 'specialtyId', constraints: { isUuid: 'specialtyId must be a UUID' } },
    ]).getResponse() as { message: string[] };
    expect(res.message).toEqual(['Specialty: please choose an option from the list.']);
  });
});
