import { readFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { ExportStmt, ImportStmt, Stmt } from "../ast";
import { tokenize } from "../lexer";
import { Parser } from "../parser";
import { JsGenerator } from "./generator";
import { indent } from "./text";

export class FaithBundler {
	private readonly cache = new Map<string, Stmt[]>();
	private readonly stack = new Set<string>();
	private readonly exportRoots = [];

	compileFile(path: string) {
		return this.compileResolvedFile(resolve(path));
	}

	private compileResolvedFile(path: string) {
		if (this.stack.has(path)) {
			const cycle = [
				...this.stack,
				path,
			].join(" -> ");
			throw new Error(`Circular Faith import: ${cycle}`);
		}

		this.stack.add(path);
		try {
			const stmts = this.parseFile(path);
			const generator = new JsGenerator((stmt, level) =>
				this.inlineModule(path, stmt, level),
			);
			return generator.program(stmts);
		} finally {
			this.stack.delete(path);
		}
	}

	private inlineModule(
		fromPath: string,
		stmt: ImportStmt | ExportStmt,
		level: number,
	) {
		if (stmt.type === "Export") {
			return this.inlineExport(fromPath, stmt, level);
		}

		return this.inlineImport(fromPath, stmt, level);
	}

	private inlineImport(fromPath: string, stmt: ImportStmt, level: number) {
		const target = this.resolveImportPath(fromPath, stmt.name);
		const pad = "  ".repeat(level);
		const compiled = indent(this.compileResolvedFile(target), (level + 1) * 2);
		return [
			`${pad}await __rt.withImportArgs(${JSON.stringify(stmt.args)}, async () => {`,
			compiled,
			`${pad}});`,
		];
	}

	private inlineExport(fromPath: string, stmt: ExportStmt, level: number) {
		const target = this.resolveExportPath(fromPath, stmt.name);
		const exportRoot =
			this.exportRoots[this.exportRoots.length - 1] ??
			resolve(dirname(fromPath), "f--");
		const compiled = this.compileResolvedExportFile(target, exportRoot);
		if (compiled.length === 0) {
			return [];
		}

		const pad = "  ".repeat(level);
		const body = indent(compiled, (level + 1) * 2);
		const wrapped =
			stmt.alias === null
				? body
				: [
						`${pad}  await __rt.withExportAlias(${JSON.stringify(stmt.alias)}, async () => {`,
						indent(compiled, (level + 2) * 2),
						`${pad}  });`,
					].join("\n");
		return [
			`${pad}await __rt.withImportArgs(${JSON.stringify(stmt.args)}, async () => {`,
			wrapped,
			`${pad}});`,
		];
	}

	private compileResolvedExportFile(path: string, exportRoot: string) {
		if (this.stack.has(path)) {
			const cycle = [
				...this.stack,
				path,
			].join(" -> ");
			throw new Error(`Circular Faith export: ${cycle}`);
		}

		this.stack.add(path);
		this.exportRoots.push(exportRoot);
		try {
			const stmts = this.parseFile(path).filter(
				stmt =>
					stmt.type === "FunctionDef" ||
					stmt.type === "Import" ||
					stmt.type === "Export",
			);
			const generator = new JsGenerator((stmt, level) =>
				this.inlineModule(path, stmt, level),
			);
			return generator.program(stmts);
		} finally {
			this.exportRoots.pop();
			this.stack.delete(path);
		}
	}

	private resolveImportPath(fromPath: string, name: string) {
		if (name.startsWith("stdlib.")) {
			return resolve(
				resolveStdlibRoot(),
				`${name.slice(7).replaceAll(".", sep)}.faith`,
			);
		}
		return resolve(dirname(fromPath), `${name.replaceAll(".", sep)}.faith`);
	}

	private resolveExportPath(fromPath: string, name: string) {
		const exportRoot =
			this.exportRoots[this.exportRoots.length - 1] ??
			resolve(dirname(fromPath), "f--");
		if (name.startsWith("stdlib.")) {
			return resolve(
				resolveStdlibRoot(),
				`${name.slice(7).replaceAll(".", sep)}.faith`,
			);
		}
		return resolve(exportRoot, `${name.replaceAll(".", sep)}.faith`);
	}

	private parseFile(path: string): Stmt[] {
		const resolvedPath = resolve(path);
		const cached = this.cache.get(resolvedPath);
		if (cached !== undefined) {
			return cached;
		}

		const source = readFileSync(resolvedPath, "utf8");
		const stmts = new Parser(tokenize(source)).parseProgram();
		this.cache.set(resolvedPath, stmts);
		return stmts;
	}
}

function resolveStdlibRoot() {
	return resolve(dirname(fileURLToPath(import.meta.url)), "../../stdlib");
}
