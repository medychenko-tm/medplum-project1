import { describe, expect, it } from 'vitest';
import { InvalidNhsNumberError, parseNhsNumber, requireNhsNumber } from './nhs-number.ts';

// Every number here is synthetic, from the 999 test range, and was checked by hand against the
// Modulus 11 rule (see docs/knowledge/uk-healthcare-primer.md#nhs-number).

const notValid = (input: string, reason: string): string =>
  `"${input}" is not a valid NHS number: ${reason}`;
const ONLY_DIGITS = 'it may contain only digits, spaces and hyphens.';

describe('parseNhsNumber', () => {
  it.each([
    ['9990000018', '9990000018'],
    ['999 000 0018', '9990000018'],
    ['999 000 0026', '9990000026'],
    ['999-000-0026', '9990000026'],
    [' 9990000026 ', '9990000026'],
    ['\t9990000026\n', '9990000026'],
    // The calculation gives 11, so the check digit is 0.
    ['9990000050', '9990000050'],
  ])('accepts %j as %s', (input, nhsNumber) => {
    expect(parseNhsNumber(input)).toEqual({ ok: true, nhsNumber });
  });

  it.each([
    ['9990000019', 'wrong-check-digit', 'the check digit should be 8, not 9.'],
    // The calculation gives 10, so no tenth digit can be right.
    ['9990000000', 'check-digit-impossible', 'no check digit can make it valid.'],
    ['999000001', 'wrong-length', 'it has 9 digits, not 10.'],
    ['99900000188', 'wrong-length', 'it has 11 digits, not 10.'],
    ['', 'wrong-length', 'it has 0 digits, not 10.'],
    ['   ', 'wrong-length', 'it has 0 digits, not 10.'],
    ['---', 'wrong-length', 'it has 0 digits, not 10.'],
    ['9', 'wrong-length', 'it has 1 digit, not 10.'],
    ['99900000A8', 'invalid-characters', ONLY_DIGITS],
    ['999.000.0018', 'invalid-characters', ONLY_DIGITS],
    // Pasted from a web page or PDF: non-breaking spaces, en dashes, full-width digits.
    // Only ASCII spaces are cleaned; these look the same on screen but are refused.
    ['999\u00a0000\u00a00018', 'invalid-characters', ONLY_DIGITS],
    ['999\u2013000\u20130018', 'invalid-characters', ONLY_DIGITS],
    ['９９９０００００１８', 'invalid-characters', ONLY_DIGITS],
    ['999\t000\t0018', 'invalid-characters', ONLY_DIGITS],
  ])('refuses %j as %s', (input, problem, reason) => {
    expect(parseNhsNumber(input)).toEqual({ ok: false, problem, message: notValid(input, reason) });
  });
});

describe('requireNhsNumber', () => {
  it('returns the cleaned number', () => {
    expect(requireNhsNumber('999 000 0018')).toBe('9990000018');
  });

  it('throws InvalidNhsNumberError with the problem and the message', () => {
    let caught: unknown;
    try {
      requireNhsNumber('9990000019');
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(InvalidNhsNumberError);
    expect(caught).toMatchObject({
      name: 'InvalidNhsNumberError',
      problem: 'wrong-check-digit',
      message: notValid('9990000019', 'the check digit should be 8, not 9.'),
    });
  });
});
