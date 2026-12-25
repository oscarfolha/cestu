import { productType } from '@/domain/productTypes';
import type { CartLine } from '@/domain/types';
import { useSettings } from '@/stores/settings';

/** Name of a cart line in the user's language. */
export function useLineLabel(): (line: CartLine) => string {
  const locale = useSettings((s) => s.locale);
  return (line) => {
    if (line.kind === 'exact') return line.label;
    const names: Record<string, string> | undefined = productType(line.type)?.names;
    return names?.[locale] ?? names?.en ?? line.type;
  };
}
