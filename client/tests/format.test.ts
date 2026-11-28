import { describe, expect, it } from 'vitest';
import { auditLabel } from '../src/lib/audit-labels';
import { formatAge, formatDate, formatDateTime, formatNumber, percent } from '../src/lib/format';

describe('percent', () => {
  it('округляет до целого и защищён от деления на ноль', () => {
    expect(percent(1, 3)).toBe(33);
    expect(percent(2, 3)).toBe(67);
    expect(percent(0, 0)).toBe(0);
    expect(percent(5, 5)).toBe(100);
  });
});

describe('форматирование', () => {
  it('число разделяет тысячи', () => {
    expect(formatNumber(3936).replace(/\s/g, ' ')).toBe('3 936');
  });

  it('неверная дата даёт тире', () => {
    expect(formatDateTime('не дата')).toBe('—');
    expect(formatDateTime('2026-03-05T09:07:00', { year: true })).toBe('05.03.2026, 09:07');
  });
});

describe('formatDate', () => {
  it('переводит ГГГГ-ММ-ДД в ДД.ММ.ГГГГ, прочее не меняет', () => {
    expect(formatDate('2005-02-12')).toBe('12.02.2005');
    expect(formatDate('не дата')).toBe('не дата');
    expect(formatDate('')).toBe('');
  });
});

describe('auditLabel', () => {
  it('известное действие переводится, неизвестное остаётся как есть', () => {
    expect(auditLabel('create_payment')).toBe('Принят платёж');
    expect(auditLabel('something_new')).toBe('something_new');
  });
});
describe('formatAge', () => {
  it('склоняет «год / года / лет»', () => {
    expect(formatAge(1)).toBe('1 год');
    expect(formatAge(21)).toBe('21 год');
    expect(formatAge(22)).toBe('22 года');
    expect(formatAge(18)).toBe('18 лет');
    expect(formatAge(11)).toBe('11 лет');
    expect(formatAge(112)).toBe('112 лет');
    expect(formatAge(25)).toBe('25 лет');
  });
});
