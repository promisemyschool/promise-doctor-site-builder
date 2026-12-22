import { BadRequestException, ValidationError } from '@nestjs/common';

/** "specialtyId" -> "Specialty", "patientPhone" -> "Patient phone". */
function fieldLabel(property: string): string {
  const words = property
    .replace(/Id$/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function describe(label: string, rule: string, fallback: string): string {
  if (rule === 'isUuid') return `${label}: please choose an option from the list.`;
  if (rule === 'isEmail') return `${label}: enter a valid email address.`;
  if (rule === 'isString' || rule === 'isNotEmpty') return `${label} is required.`;
  if (rule === 'whitelistValidation') return `${label} is not an accepted field.`;
  if (rule === 'matches') return `${label} is not in the expected format.`;
  return fallback;
}

/** Turns class-validator output into messages a doctor or patient can act on. */
export function friendlyValidationError(errors: ValidationError[]): BadRequestException {
  const messages: string[] = [];
  const walk = (list: ValidationError[]) => {
    for (const error of list) {
      const [first] = Object.entries(error.constraints ?? {});
      if (first) messages.push(describe(fieldLabel(error.property), first[0], first[1]));
      if (error.children?.length) walk(error.children);
    }
  };
  walk(errors);
  return new BadRequestException(messages.length ? messages : ['Please check the form and try again.']);
}
