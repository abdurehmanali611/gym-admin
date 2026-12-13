import { APEX_ALL_NAV } from "@/constants/apexNav";

export function apexPageTitle(pathname: string, search = ""): string {
  const params = new URLSearchParams(search);
  for (const item of APEX_ALL_NAV) {
    const [path, query] = item.href.split("?");
    if (query) {
      const want = new URLSearchParams(query);
      if (pathname === path && [...want.entries()].every(([k, v]) => params.get(k) === v)) return item.label;
    }
  }
  for (const item of APEX_ALL_NAV) {
    const [path, query] = item.href.split("?");
    if (query) continue;
    if (pathname === path || (item.matchPrefix && pathname.startsWith(`${path}/`))) return item.label;
  }
  if (pathname.startsWith("/tenants/")) return "Tenant detail";
  if (pathname.startsWith("/payments/")) return "Payments";
  return "Apex console";
}
