import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
// Minimal .env.local loader for standalone scripts (tsx seed/tests).
// Next.js loads .env.local itself at runtime; this only fills gaps outside Next.
export function loadLocalEnv() {
  if (process.env.MONGODB_URI && process.env.JWT_SECRET) return;
  const candidates = [join(process.cwd(), ".env.local"), join(process.cwd(), ".env")];
  for (const path of candidates) {
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
    break;
  }
}
