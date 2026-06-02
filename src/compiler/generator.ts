import { ExportStmt, Expr, ImportStmt, Stmt } from "../ast";
import { quote, quoteNullable } from "./text";

export type InlineImportResolver = (stmt: ImportStmt | ExportStmt, level: number) => string[];

export class JsGenerator {
	private tempId = 0;

	constructor(private readonly inlineResolver?: InlineImportResolver) {}

	program(stmts: Stmt[]): string {
		return this.statements(stmts, 0).join("\n");
	}

	private statements(stmts: Stmt[], level: number): string[] {
		return stmts.flatMap((stmt) => this.stmt(stmt, level));
	}

	private stmt(stmt: Stmt, level: number): string[] {
		const pad = "  ".repeat(level);

		switch (stmt.type) {
			case "Assign":
				return [`${pad}await __rt.assign(${quote(stmt.target)}, async () => ${this.expr(stmt.value)}, ${quote(stmt.kind)});`];
			case "Print":
				return [`${pad}__rt.print(${this.expr(stmt.expr)});`];
			case "ReadStmt":
				return [`${pad}__rt.read(${quoteNullable(stmt.prompt)});`];
			case "SummonStmt":
				return [`${pad}await __rt.summon(${quote(stmt.code)}, [${stmt.args.map((arg) => this.expr(arg)).join(", ")}]);`];
			case "If":
				return [
					`${pad}if (__rt.random() < (__rt.num(${this.expr(stmt.expr)}) % 100) / 100) {`,
					...this.statements(stmt.body, level + 1),
					`${pad}}`,
				];
			case "Else":
				return [
					`${pad}if (__rt.num(${this.expr(stmt.expr)}) !== 0) {`,
					...this.statements(stmt.body, level + 1),
					`${pad}}`,
				];
			case "Loop":
				return this.loopStmt(stmt, pad, level);
			case "Switch":
				return [
					`${pad}while (__rt.num(${this.expr(stmt.expr)}) !== 0) {`,
					...this.statements(stmt.body, level + 1),
					`${pad}}`,
				];
			case "Break":
				return this.breakStmt(stmt, pad, level);
			case "FunctionDef":
				return this.functionDefStmt(stmt, pad, level);
			case "Import":
				return this.importStmt(stmt, pad, level);
			case "Export":
				return this.exportStmt(stmt, pad, level);
			case "Exit":
				return [`${pad}__rt.exit(${this.expr(stmt.expr)});`];
		}
	}

	private loopStmt(stmt: Stmt & { type: "Loop" }, pad: string, level: number): string[] {
		const n = this.temp("n");
		const count = this.temp("count");
		const i = this.temp("i");
		return [
			`${pad}{`,
			`${pad}  const ${n} = __rt.num(${this.expr(stmt.expr)});`,
			`${pad}  if (${n} > 0) {`,
			`${pad}    const ${count} = __rt.randomInt(1, ${n});`,
			`${pad}    for (let ${i} = 0; ${i} < ${count}; ${i} += 1) {`,
			...this.statements(stmt.body, level + 3),
			`${pad}    }`,
			`${pad}  }`,
			`${pad}}`,
		];
	}

	private breakStmt(stmt: Stmt & { type: "Break" }, pad: string, level: number): string[] {
		const n = this.temp("n");
		const i = this.temp("i");
		return [
			`${pad}{`,
			`${pad}  const ${n} = __rt.num(${this.expr(stmt.expr)});`,
			`${pad}  if (${n} > 0) {`,
			`${pad}    for (let ${i} = 0; ${i} < ${n}; ${i} += 1) {`,
			...this.statements(stmt.body, level + 3),
			`${pad}    }`,
			`${pad}  }`,
			`${pad}}`,
		];
	}

	private importStmt(stmt: ImportStmt, pad: string, level: number): string[] {
		if (this.inlineResolver === undefined) {
			return [`${pad}await __rt.importFaith(${quote(stmt.name)}, ${JSON.stringify(stmt.args)});`];
		}

		return this.inlineResolver(stmt, level);
	}

	private exportStmt(stmt: ExportStmt, pad: string, level: number): string[] {
		if (this.inlineResolver === undefined) {
			return [`${pad}await __rt.exportFaith(${quote(stmt.name)}, ${JSON.stringify(stmt.args)});`];
		}

		return this.inlineResolver(stmt, level);
	}

	private functionDefStmt(stmt: Stmt & { type: "FunctionDef" }, pad: string, level: number): string[] {
		return [
			`${pad}__rt.defineFunction(${quote(stmt.name)}, ${JSON.stringify(stmt.params)}, async (__rt) => {`,
			...this.statements(stmt.body, level + 1),
			`${pad}  return ${this.expr(stmt.returnExpr)};`,
			`${pad}});`,
		];
	}

	private expr(expr: Expr): string {
		switch (expr.type) {
			case "Integer":
				return String(expr.value);
			case "String":
				return quote(expr.value);
			case "Array":
				return `[${expr.elements.map((element) => this.expr(element)).join(", ")}]`;
			case "Index":
				return `__rt.index(${this.expr(expr.target)}, ${this.expr(expr.index)})`;
			case "Call":
				return `await __rt.callFunction(${quote(expr.name)}, [${expr.args.map((arg) => this.expr(arg)).join(", ")}])`;
			case "Summon":
				return `await __rt.summon(${quote(expr.code)}, [${expr.args.map((arg) => this.expr(arg)).join(", ")}])`;
			case "Variable":
				return `__rt.get(${quote(expr.name)})`;
			case "BinOp":
				return `__rt.bin(${quote(expr.op)}, ${this.expr(expr.left)}, ${this.expr(expr.right)})`;
			case "UnaryOp":
				return `__rt.unary(${quote(expr.op)}, ${this.expr(expr.operand)})`;
			case "Read":
				return `__rt.read(${quoteNullable(expr.prompt)})`;
		}
	}

	private temp(name: string): string {
		const value = `__faith_${name}_${this.tempId}`;
		this.tempId += 1;
		return value;
	}
}
