import { describe, expect, it } from 'vitest';

import {
  formatCentsAsCurrency,
  formatCentsAsEditableAmount,
  formatMinorAsCurrency,
  parseAmountToCents,
} from './money';

// U+00A0 non-breaking space and U+202F narrow non-breaking space — the two
// "exotic" spaces Intl emits as thousands separators in some locales.
const NBSP = ' ';
const NNBSP = ' ';

describe('parseAmountToCents — 2-decimal currency (EUR)', () => {
  it('parses whole amounts as full minor units (5 → 500, not 5)', () => {
    expect(parseAmountToCents('5', 'EUR')).toBe(500);
    expect(parseAmountToCents('56', 'EUR')).toBe(5600);
    expect(parseAmountToCents('0', 'EUR')).toBe(0);
  });

  it('parses a decimal fraction, padding a single digit to two', () => {
    expect(parseAmountToCents('5,50', 'EUR')).toBe(550);
    expect(parseAmountToCents('0,56', 'EUR')).toBe(56);
    expect(parseAmountToCents('0,5', 'EUR')).toBe(50);
    expect(parseAmountToCents('0,05', 'EUR')).toBe(5);
  });

  it('accepts English notation (dot decimal, comma grouping)', () => {
    expect(parseAmountToCents('1,234.56', 'EUR')).toBe(123456);
    expect(parseAmountToCents('1234.56', 'EUR')).toBe(123456);
  });

  it('accepts Spanish notation (comma decimal, dot grouping)', () => {
    expect(parseAmountToCents('1.234,56', 'EUR')).toBe(123456);
    expect(parseAmountToCents('1234,56', 'EUR')).toBe(123456);
  });

  it('treats a 3-digit tail after the last separator as grouping, not decimals', () => {
    expect(parseAmountToCents('1.500', 'EUR')).toBe(150000); // €1,500.00
    expect(parseAmountToCents('1,500', 'EUR')).toBe(150000);
    expect(parseAmountToCents('1.000.000', 'EUR')).toBe(100000000);
  });

  it('accepts spaces as thousands grouping, including exotic spaces', () => {
    expect(parseAmountToCents('1 234,56', 'EUR')).toBe(123456);
    expect(parseAmountToCents(`1${NBSP}234,56`, 'EUR')).toBe(123456);
    expect(parseAmountToCents(`1${NNBSP}234,56`, 'EUR')).toBe(123456);
  });

  it('allows a missing integer part when there is a fraction', () => {
    expect(parseAmountToCents(',50', 'EUR')).toBe(50);
    expect(parseAmountToCents('.50', 'EUR')).toBe(50);
  });
});

describe('parseAmountToCents — currency sign handling', () => {
  it('strips a leading or trailing sign, with or without a space', () => {
    expect(parseAmountToCents('€5', 'EUR')).toBe(500);
    expect(parseAmountToCents('5€', 'EUR')).toBe(500);
    expect(parseAmountToCents('5 €', 'EUR')).toBe(500);
    expect(parseAmountToCents('$5', 'USD')).toBe(500);
  });

  it('strips multi-character signs (kr, R$, S/)', () => {
    expect(parseAmountToCents('kr 5', 'NOK')).toBe(500);
    expect(parseAmountToCents('5 kr', 'NOK')).toBe(500);
    expect(parseAmountToCents('R$ 5', 'BRL')).toBe(500);
    expect(parseAmountToCents('S/ 5', 'PEN')).toBe(500);
  });
});

describe('parseAmountToCents — 0-decimal currency (CLP, COP)', () => {
  it('treats dot grouping as whole units (no cents)', () => {
    expect(parseAmountToCents('1.500', 'CLP')).toBe(1500);
    expect(parseAmountToCents('1500', 'CLP')).toBe(1500);
    expect(parseAmountToCents('1.000.000', 'COP')).toBe(1000000);
  });

  it('rejects a decimal fraction as a typo', () => {
    expect(parseAmountToCents('12,50', 'CLP')).toBeNull();
    expect(parseAmountToCents('12.50', 'COP')).toBeNull();
  });
});

describe('parseAmountToCents — rejections', () => {
  it('rejects empty, blank and sign-only input', () => {
    expect(parseAmountToCents('', 'EUR')).toBeNull();
    expect(parseAmountToCents('   ', 'EUR')).toBeNull();
    expect(parseAmountToCents('€', 'EUR')).toBeNull();
  });

  it('rejects negatives, plus signs and letters', () => {
    expect(parseAmountToCents('-5', 'EUR')).toBeNull();
    expect(parseAmountToCents('+5', 'EUR')).toBeNull();
    expect(parseAmountToCents('5e3', 'EUR')).toBeNull();
    expect(parseAmountToCents('abc', 'EUR')).toBeNull();
  });

  it('rejects trailing separators', () => {
    expect(parseAmountToCents('5.', 'EUR')).toBeNull();
    expect(parseAmountToCents('5,', 'EUR')).toBeNull();
  });

  it('rejects mixed grouping characters and malformed groups', () => {
    expect(parseAmountToCents('1.234,567', 'EUR')).toBeNull(); // two grouping chars
    expect(parseAmountToCents('1.23.456', 'EUR')).toBeNull(); // 2-digit inner group
    expect(parseAmountToCents('01.234', 'EUR')).toBeNull(); // leading-zero first group
  });

  it('rejects amounts that overflow the safe-integer range', () => {
    expect(parseAmountToCents('99999999999999999', 'EUR')).toBeNull();
  });
});

describe('formatCentsAsEditableAmount', () => {
  it('returns an empty string for missing, zero or negative amounts', () => {
    expect(formatCentsAsEditableAmount(null, 'es-ES', 'EUR')).toBe('');
    expect(formatCentsAsEditableAmount(undefined, 'es-ES', 'EUR')).toBe('');
    expect(formatCentsAsEditableAmount(0, 'es-ES', 'EUR')).toBe('');
    expect(formatCentsAsEditableAmount(-5, 'es-ES', 'EUR')).toBe('');
  });

  it('drops the fraction when the amount is a whole unit', () => {
    expect(formatCentsAsEditableAmount(500, 'es-ES', 'EUR')).toBe('5');
    expect(formatCentsAsEditableAmount(150000, 'es-ES', 'EUR')).toBe('1500');
  });

  it('uses the locale decimal separator and zero-pads the fraction', () => {
    expect(formatCentsAsEditableAmount(550, 'es-ES', 'EUR')).toBe('5,50');
    expect(formatCentsAsEditableAmount(550, 'en-US', 'EUR')).toBe('5.50');
    expect(formatCentsAsEditableAmount(56, 'es-ES', 'EUR')).toBe('0,56');
    expect(formatCentsAsEditableAmount(5, 'es-ES', 'EUR')).toBe('0,05');
  });

  it('never emits a fraction for 0-decimal currencies', () => {
    expect(formatCentsAsEditableAmount(1500, 'es-CL', 'CLP')).toBe('1500');
    expect(formatCentsAsEditableAmount(1000000, 'en-US', 'COP')).toBe('1000000');
  });
});

describe('parse ↔ editable-format round-trip', () => {
  it('holds for EUR in both locales', () => {
    for (const cents of [1, 5, 50, 56, 99, 100, 500, 550, 123456]) {
      for (const locale of ['es-ES', 'en-US']) {
        const editable = formatCentsAsEditableAmount(cents, locale, 'EUR');
        expect(parseAmountToCents(editable, 'EUR')).toBe(cents);
      }
    }
  });

  it('holds for 0-decimal currencies', () => {
    for (const cents of [1500, 1000000, 4000000]) {
      const editable = formatCentsAsEditableAmount(cents, 'es-CL', 'CLP');
      expect(parseAmountToCents(editable, 'CLP')).toBe(cents);
    }
  });
});

describe('formatCentsAsCurrency', () => {
  it('formats EUR in Spanish with a comma decimal separator and the € sign', () => {
    // Grouping (the "1.234" dot) is delegated to Intl and varies with the
    // runtime's ICU data (present on-device, absent in Node), so we assert only
    // money.ts's deterministic contract: comma decimals and the currency sign.
    const eur = formatCentsAsCurrency(123456, 'es-ES', 'EUR');
    expect(eur).toContain('234,56');
    expect(eur).toContain('€');
  });

  it('forces 0-decimal currencies to show no fraction, even across locales', () => {
    const clpEs = formatCentsAsCurrency(1500, 'es-CL', 'CLP');
    expect(clpEs).toContain('1.500');
    expect(clpEs).not.toMatch(/1\.500[.,]\d/);

    const clpEn = formatCentsAsCurrency(1500, 'en-US', 'CLP');
    expect(clpEn).toContain('1,500');
    expect(clpEn).not.toMatch(/1,500[.,]\d/);
  });

  it('reuses a cached formatter on repeated calls', () => {
    // Second call hits the memo branch — same input, same output.
    expect(formatCentsAsCurrency(100, 'es-ES', 'EUR')).toBe(
      formatCentsAsCurrency(100, 'es-ES', 'EUR'),
    );
  });
});

describe('formatMinorAsCurrency — arbitrary ISO code', () => {
  it('formats an amount using the caller-supplied fraction digits', () => {
    expect(formatMinorAsCurrency(100000, 'en-US', 'USD', 2)).toContain('1,000.00');
  });

  it('supports 0-decimal ISO codes beyond the app catalog (e.g. JPY)', () => {
    const jpy = formatMinorAsCurrency(123456, 'en-US', 'JPY', 0);
    expect(jpy).toContain('123,456');
    expect(jpy).not.toContain('.00');
  });
});
