import { readFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function inlineRuntimeModuleSource(): string {
	const runtimeSource = readRuntimeModuleSources();
	const jsSource = new Bun.Transpiler({ loader: "ts" }).transformSync(runtimeSource);

	return jsSource
		.replace(/^export\s+(class|function|const)\s+/gm, "$1 ")
		.replace(/^export\s*\{[^}]+\};?\s*$/gm, "")
		.trim();
}

function readRuntimeModuleSources(): string {
	const runtimeDir = resolveRuntimeModuleDir();
	const sources = [
		"errors.ts",
		"types.ts",
		"import-scope.ts",
		"values.ts",
		"operators.ts",
		"runtime.ts",
		"index.ts",
	].map((file) => readFileSync(resolve(runtimeDir, file), "utf8"));

	return sources
		.join("\n")
		.replace(/^import\s+(?:type\s+)?[^;]+\s+from\s+["']\.[^;]+;\s*$/gm, "")
		.replace(/^export\s+type\s+\{[^}]+\}(?:\s+from\s+[^;]+)?;?\s*$/gm, "")
		.replace(/^export\s+\{[^}]+\}(?:\s+from\s+[^;]+)?;?\s*$/gm, "")
		.replace(/^export\s+/gm, "");
}

function resolveRuntimeModuleDir(): string {
	const currentPath = fileURLToPath(import.meta.url);
	return resolve(dirname(currentPath), "../runtime");
}
