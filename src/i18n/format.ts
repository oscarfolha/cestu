import { useSettings } from '@/stores/settings';
import type { Quantity } from '@/domain/types';

import { LANGUAGES, translate, type Locale } from './index';

export function formatters(locale: Locale) {
  const tag = LANGUAGES[locale].intl;
  const number = (n: number, max = 2) =>
    new Intl.NumberFormat(tag, { maximumFractionDigits: max }).format(n);
  const money = (n: number) =>
    new Intl.NumberFormat(tag, { style: 'currency', currency: 'EUR' }).format(n);
  const date = (iso: string) =>
    new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short' }).format(new Date(iso));
  return {
    money,
    number,
    date,
    unitPrice: (price: number, q: Quantity) => `${money(price / q.amount)}/${q.unit}`,
    quantity: ({ amount, unit }: Quantity) => {
      if (unit === 'un') return `${number(amount)} un`;
      if (amount < 1) return `${number(amount * 1000, 0)} ${unit === 'kg' ? 'g' : 'ml'}`;
      return `${number(amount)} ${unit}`;
    },
    when: (iso: string, now: number) => {
      const day = new Date(iso);
      if (day.toDateString() !== new Date(now).toDateString()) {
        return translate(locale, 'feed.on', { date: date(iso) });
      }
      const time = new Intl.DateTimeFormat(tag, { hour: '2-digit', minute: '2-digit' }).format(day);
      return translate(locale, 'feed.today', { time });
    },
  };
}

export function useFormat() {
  return formatters(useSettings((s) => s.locale));
}
