// NHS number parsing: turns what someone typed into the stored ten-digit form, or says why it
// cannot. Pure TypeScript: keep this module free of Medplum imports and of any I/O.
//
// The rule (Modulus 11) is explained in docs/knowledge/uk-healthcare-primer.md#nhs-number.

/** Why a typed value is not a valid NHS number. Checked in this order. */
export type NhsNumberProblem =
  'invalid-characters' | 'wrong-length' | 'check-digit-impossible' | 'wrong-check-digit';

/** The cleaned ten-digit number, or the problem with a message that says what to fix. */
export type NhsNumberResult =
  { ok: true; nhsNumber: string } | { ok: false; problem: NhsNumberProblem; message: string };

/** A value was used as an NHS number but is not a valid one. */
export class InvalidNhsNumberError extends Error {
  override name = 'InvalidNhsNumberError';
  readonly problem: NhsNumberProblem;

  constructor(message: string, problem: NhsNumberProblem) {
    super(message);
    this.problem = problem;
  }
}

// Only ASCII digits, the ASCII space and the ASCII hyphen-minus may appear inside the number.
const ALLOWED = /^[0-9 -]*$/;
const SEPARATORS = /[ -]/g;
const WEIGHTS = [10, 9, 8, 7, 6, 5, 4, 3, 2];

/** The check digit for the first nine digits, or 10 when no check digit can be right. */
function checkDigit(firstNine: string): number {
  const sum = WEIGHTS.reduce((total, weight, i) => total + weight * Number(firstNine[i]), 0);
  const result = 11 - (sum % 11);
  return result === 11 ? 0 : result;
}

/** Parses a typed NHS number. Never throws. */
export function parseNhsNumber(input: string): NhsNumberResult {
  const refuse = (problem: NhsNumberProblem, reason: string): NhsNumberResult => ({
    ok: false,
    problem,
    message: `"${input}" is not a valid NHS number: ${reason}`,
  });

  const trimmed = input.trim();
  if (!ALLOWED.test(trimmed)) {
    return refuse('invalid-characters', 'it may contain only digits, spaces and hyphens.');
  }

  const digits = trimmed.replace(SEPARATORS, '');
  if (digits.length !== 10) {
    const noun = digits.length === 1 ? 'digit' : 'digits';
    return refuse('wrong-length', `it has ${digits.length} ${noun}, not 10.`);
  }

  const expected = checkDigit(digits.slice(0, 9));
  if (expected === 10) {
    return refuse('check-digit-impossible', 'no check digit can make it valid.');
  }
  const actual = Number(digits[9]);
  if (actual !== expected) {
    return refuse('wrong-check-digit', `the check digit should be ${expected}, not ${actual}.`);
  }

  return { ok: true, nhsNumber: digits };
}

/** Returns the ten-digit form or throws InvalidNhsNumberError with the parser's message. */
export function requireNhsNumber(input: string): string {
  const result = parseNhsNumber(input);
  if (!result.ok) {
    throw new InvalidNhsNumberError(result.message, result.problem);
  }
  return result.nhsNumber;
}
