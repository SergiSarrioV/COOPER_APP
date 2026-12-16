import { describe, expect, it } from 'vitest';

import { movementsCsvFileName, movementsToCsv, type MovementsCsvOptions } from './csv';
import type { Movement } from '../finance';

const movements: Movement[] = [
  {
    id: 'mv-2',
    dateISO: '2026-07-03',
    type: 'expense',
    categoryId: 'alimentacion',
    concept: 'Compra; con "comillas"\ny salto',
    amountCents: 12345,
    status: 'pending',
  },
  {
    id: 'mv-1',
    dateISO: '2026-06-01',
    type: 'income',
    categoryId: 'salario',
    concept: 'Nómina junio',
    amountCents: 3400000,
    status: 'paid',
  },
];

const spanish: MovementsCsvOptions = {
  delimiter: ';',
  decimalSeparator: ',',
  fractionDigits: 2,
  headers: ['Fecha', 'Tipo', 'Categoría', 'Concepto', 'Importe', 'Estado'],
  typeLabels: { income: 'Ingreso', expense: 'Gasto', saving: 'Ahorro' },
  statusLabels: { paid: 'Pagado', pending: 'Pendiente' },
  categoryLabel: (id) => ({ salario: 'Salario', alimentacion: 'Alimentación' })[id] ?? id,
  formatDate: (iso) => iso.split('-').reverse().join('/'),
};

describe('movementsToCsv', () => {
  const csv = movementsToCsv(movements, spanish);
  const lines = csv.slice(1).trimEnd().split('\r\n');

  it('starts with a UTF-8 BOM so Excel decodes accents', () => {
    expect(csv.startsWith('﻿')).toBe(true);
  });

  it('renders header + one row per movement, oldest first', () => {
    expect(lines[0]).toBe('Fecha;Tipo;Categoría;Concepto;Importe;Estado');
    expect(lines[1]).toBe('01/06/2026;Ingreso;Salario;Nómina junio;34000,00;Pagado');
  });

  it('quotes and escapes fields containing the delimiter, quotes or newlines', () => {
    expect(lines[2]).toBe(
      '03/07/2026;Gasto;Alimentación;"Compra; con ""comillas""\ny salto";123,45;Pendiente',
    );
  });

  it('writes amounts as plain decimals of integer cents (never floats)', () => {
    const english = movementsToCsv(movements, {
      ...spanish,
      delimiter: ',',
      decimalSeparator: '.',
    });
    expect(english).toContain('34000.00');
    expect(english).toContain('123.45');
  });

  it('exports 0-decimal currencies (CLP/COP) as whole units, never as cents', () => {
    // 1500 CLP is stored as 1500 whole units — it must not become "15,00".
    const clp = movementsToCsv([{ ...movements[1], amountCents: 1500 }], {
      ...spanish,
      fractionDigits: 0,
    });
    expect(clp).toContain(';1500;');
    expect(clp).not.toContain('15,00');
    expect(clp).not.toContain('1500,');
  });

  it('names the file after the export day', () => {
    expect(movementsCsvFileName('2026-07-10')).toBe('cooper-movements-2026-07-10.csv');
  });
});
