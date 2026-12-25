/** Lower case, no accents, only letters, digits and single spaces. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function tokens(text: string): string[] {
  const n = normalize(text);
  return n ? n.split(' ') : [];
}

/** Removes the brand from a normalised name, wherever it appears. */
export function withoutBrand(name: string, brand: string): string {
  if (!brand) return name;
  return ` ${name} `.replace(` ${brand} `, ' ').replace(/\s+/g, ' ').trim();
}
