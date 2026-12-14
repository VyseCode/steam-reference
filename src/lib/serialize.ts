export function serialize<T>(doc: T): T {
  if (doc && typeof (doc as { toJSON?: unknown }).toJSON === "function") {
    return (doc as unknown as { toJSON: () => T }).toJSON();
  }
  return doc;
}
export function iso(d: Date | string | undefined | null): string | null {
  if (!d) return null;
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
