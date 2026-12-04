export function joinApiPath(base: string, path: string): string {
  const cleanBase = base.replace(/\/+$/, "");
  let normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (normalizedPath === "/api/v1") normalizedPath = "";
  else if (normalizedPath.startsWith("/api/v1/")) normalizedPath = normalizedPath.slice("/api/v1".length);
  return `${cleanBase}${normalizedPath}`;
}
