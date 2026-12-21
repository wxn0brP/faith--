import { RuntimeError } from "./errors";
import { FaithImportScope } from "./import-scope";
import type { FaithRuntime } from "./runtime";

const FAITH_SEP = "/";

function normalizePath(path: string) {
	return path.replaceAll("\\", FAITH_SEP);
}

function dirname(path: string) {
	const normalized = normalizePath(path);
	const index = normalized.lastIndexOf(FAITH_SEP);
	if (index < 0) {
		return ".";
	}
	if (index === 0) {
		return FAITH_SEP;
	}
	return normalized.slice(0, index);
}

function joinPath(root: string, relative: string) {
	return `${normalizePath(root).replace(/\/+$/, "")}/${normalizePath(relative).replace(/^\/+/, "")}`;
}

export class ModuleManager {
	private readonly importScopes: FaithImportScope[] = [];
	private readonly exportRoots: string[] = [];
	private readonly exportAliases: string[] = [];

	constructor(private readonly rt: FaithRuntime) {}

	get currentExportAlias(): string | undefined {
		return this.exportAliases[this.exportAliases.length - 1];
	}

	get currentExportRoot(): string | undefined {
		return this.exportRoots[this.exportRoots.length - 1];
	}

	async importFaith(name: string, args: number[]) {
		if (this.rt.importHandler === null) {
			throw new RuntimeError("Faith import requires an import handler");
		}

		const path = name.startsWith("stdlib.")
			? await this.resolveStdlibPath(name)
			: joinPath(this.rt.baseDir, `${name.replaceAll(".", FAITH_SEP)}.faith`);
		const source = await readFaithSource(path, this.rt);
		await this.withImportArgs(args, async () => {
			const oldBaseDir = this.rt.baseDir;
			this.rt.baseDir = dirname(path);
			try {
				await this.rt.importHandler!(source, this.rt);
			} finally {
				this.rt.baseDir = oldBaseDir;
			}
		});
	}

	async exportFaith(name: string, args: number[], alias: string | null = null) {
		if (this.rt.exportHandler === null) {
			throw new RuntimeError("Faith export requires an export handler");
		}

		const exportRoot = name.startsWith("stdlib.")
			? await this.resolveStdlibRoot()
			: (this.exportRoots[this.exportRoots.length - 1] ??
				joinPath(this.rt.baseDir, "f--"));
		const relPath = name.startsWith("stdlib.")
			? `${name.slice(7).replaceAll(".", FAITH_SEP)}.faith`
			: `${name.replaceAll(".", FAITH_SEP)}.faith`;
		const path = joinPath(exportRoot, relPath);
		const source = await readFaithSource(path, this.rt);
		await this.withImportArgs(args, async () => {
			const oldBaseDir = this.rt.baseDir;
			this.rt.baseDir = dirname(path);
			this.exportRoots.push(exportRoot);
			try {
				if (alias === null) {
					await this.rt.exportHandler!(source, this.rt);
				} else {
					await this.withExportAlias(alias, async () => {
						await this.rt.exportHandler!(source, this.rt);
					});
				}
			} finally {
				this.exportRoots.pop();
				this.rt.baseDir = oldBaseDir;
			}
		});
	}

	async withImportArgs(args: number[], callback: () => Promise<void> | void) {
		const scope: FaithImportScope = {
			variables: {},
			sticky: new Set<string>(),
			unstable: new Set<string>(),
		};
		args.forEach((value, index) => {
			scope.variables[`fn_${index}`] = value;
		});
		this.importScopes.push(scope);

		try {
			await callback();
		} finally {
			this.importScopes.pop();
		}
	}

	async withExportAlias(alias: string, callback: () => Promise<void> | void) {
		this.exportAliases.push(alias);
		try {
			await callback();
		} finally {
			this.exportAliases.pop();
		}
	}

	getCurrentImportScope() {
		return this.importScopes[this.importScopes.length - 1];
	}

	private async resolveStdlibPath(name: string) {
		const relPath = `${name.slice(7).replaceAll(".", FAITH_SEP)}.faith`;
		return joinPath(await this.resolveStdlibRoot(), relPath);
	}

	private async resolveStdlibRoot() {
		const dir = (
			import.meta as {
				dirname?: string;
			}
		).dirname;
		if (dir === undefined) {
			throw new RuntimeError("stdlib import requires a filesystem runtime");
		}
		return joinPath(dir, "../../stdlib");
	}
}

async function readFaithSource(path: string, rt: FaithRuntime) {
	if (rt.env === "browser") {
		throw new RuntimeError("Faith import requires a filesystem runtime");
	}
	const { readFileSync } = await import("node:fs");
	return readFileSync(path, "utf8");
}
