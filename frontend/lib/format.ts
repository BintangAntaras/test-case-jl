// "home-decoration" -> "Home decoration" (for display only; the raw value is
// still used when filtering).
export function formatCategory(category: string): string {
  const spaced = category.replace(/-/g, ' ').trim()
  if (!spaced) return spaced
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}
