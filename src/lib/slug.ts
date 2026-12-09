export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "path";
}

export function uniqueSlug(input: string) {
  return `${slugify(input)}-${Math.random().toString(36).slice(2, 8)}`;
}
