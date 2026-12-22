export function matchesSearch(haystack: string, query: string): boolean {
  return haystack.toLowerCase().includes(query.trim().toLowerCase());
}

export function rowText(
  values: Array<string | number | null | undefined>,
): string {
  return values
    .filter((value) => value !== null && value !== undefined && value !== "")
    .join(" ");
}
