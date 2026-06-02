import { readFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { ExportStmt, ImportStmt, Stmt } from "../ast";
import { tokenize } from "../lexer";
import { Parser } from "../parser";
import { JsGenerator } from "./generator";
import { indent } from "./text";

export class FaithBundler {
	private readonly cache = new Map<string, Stmt[]>();
	private readonly stack = new Set<string>();

	compileFile(path: string): string {
		return this.compileResolvedFile(resolve(path));
	}

	private compileResolvedFile(path: string): string {
		if (this.stack.has(path)) {
			const cycle = [...this.stack, path].join(" -> ");
			throw new Error(`Circular Faith import: ${cycle}`);
		}

		this.stack.add(path);
		try {
			const stmts = this.parseFile(path);
			const generator = new JsGenerator((stmt, level) => this.inlineModule(path, stmt, level));
			return generator.program(stmts);
		} finally {
			this.stack.delete(path);
		}
	}

	private inlineModule(fromPath: string, stmt: ImportStmt | ExportStmt, level: number): string[] {
		if (stmt.type === "Export") {
			return this.inlineExport(fromPath, stmt, level);
		}

		return this.inlineImport(fromPath, stmt, level);
	}

	private inlineImport(fromPath: string, stmt: ImportStmt, level: number): string[] {
		const target = this.resolveImportPath(fromPath, stmt.name);
		const pad = "  ".repeat(level);
		const compiled = indent(this.compileResolvedFile(target), (level + 1) * 2);
		return [
			`${pad}await __rt.withImportArgs(${JSON.stringify(stmt.args)}, async () => {`,
			compiled,
			`${pad}});`,
		];
	}

	private inlineExport(fromPath: string, stmt: ExportStmt, level: number): string[] {
		const target = this.resolveExportPath(fromPath, stmt.name);
		const compiled = this.compileResolvedExportFile(target);
		return compiled.length === 0 ? [] : indent(compiled, level * 2).split("\n");
	}

	private compileResolvedExportFile(path: string): string {
		if (this.stack.has(path)) {
			const cycle = [...this.stack, path].join(" -> ");
			throw new Error(`Circular Faith export: ${cycle}`);
		}

		this.stack.add(path);
		try {
			const stmts = this.parseFile(path).filter((stmt) => stmt.type === "FunctionDef");
			const generator = new JsGenerator((stmt, level) => this.inlineModule(path, stmt, level));
			return generator.program(stmts);
		} finally {
			this.stack.delete(path);
		}
	}

	private resolveImportPath(fromPath: string, name: string): string {
		return resolve(dirname(fromPath), `${name.replaceAll(".", sep)}.faith`);
	}

	private resolveExportPath(fromPath: string, name: string): string {
		return resolve(dirname(fromPath), "f--", `${name.replaceAll(".", sep)}.faith`);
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
