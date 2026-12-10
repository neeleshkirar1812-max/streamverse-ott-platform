export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return base || `title-${Date.now().toString(36)}`;
}

export function makeUniqueSlug(baseTitle: string, suffix?: string | number): string {
  const clean = slugify(baseTitle);
  return suffix ? `${clean}-${suffix}` : clean;
}
