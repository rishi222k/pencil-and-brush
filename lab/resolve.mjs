// Lets plain Node run the app's own files, which leave off ".ts" and use "@/".
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
registerHooks({ resolve(spec, ctx, next) { const s = spec.startsWith("@/") ? pathToFileURL(process.cwd() + "/src/" + spec.slice(2)).href : spec; try { return next(s, ctx); } catch (e) { if (/^(\.|file:)/.test(s)) return next(s + ".ts", ctx); throw e; } } });
