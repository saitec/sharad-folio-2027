/** Where the site's files live. Empty on its own domain, "." or "/repo" when it is served from a folder. */
export const BASE = process.env.NEXT_PUBLIC_BASE ?? "";
export const asset = (path: string) => BASE + path;
