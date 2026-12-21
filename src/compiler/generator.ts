import { ExportStmt, Expr, ImportStmt, Stmt } from "../ast";
import { quote, quoteNullable } from "./text";

export type InlineImportResolver = (
	stmt: ImportStmt | ExportStmt,
	level: number,
) => string[];

export class JsGenerator {
	private tempId = 0;

	constructor(private readonly inlineResolver?: InlineImportResolver) {}

	program(stmts: Stmt[]) {
		return this.statements(stmts, 0).join("\n");
	}

	private statements(stmts: Stmt[], level: number) {
		return stmts.flatMap(stmt => this.stmt(stmt, level));
	}

	private stmt(stmt: Stmt, level: number) {
		const pad = "  ".repeat(level);

		switch (stmt.type) {
			case "Assign":
				return this.assignStmt(stmt, pad);
			case "ExprStmt":
				return [
					`${pad}${this.expr(stmt.expr)};`,
				];
			case "SummonStmt":
				return [
					`${pad}await __rt.summon(${quote(stmt.code)}, [${stmt.args.map(arg => this.expr(arg)).join(", ")}]);`,
				];
			case "Give":
				return [
					`${pad}return ${this.expr(stmt.expr)};`,
				];
			case "If":
				return [
					`${pad}if (__rt.random() < (__rt.num(${this.expr(stmt.expr)}) % 100) / 100) {`,
					...this.statements(stmt.body, level + 1),
					`${pad}}`,
				];
			case "Doubt":
				return [
					`${pad}if (__rt.random() >= (__rt.num(${this.expr(stmt.expr)}) % 100) / 100) {`,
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
			case "Walk":
				return this.walkStmt(stmt, pad, level);
			case "FunctionDef":
				return this.functionDefStmt(stmt, pad, level);
			case "Import":
				return this.importStmt(stmt, pad, level);
			case "Export":
				return this.exportStmt(stmt, pad, level);
		}
	}

	private loopStmt(
		stmt: Stmt & {
			type: "Loop";
		},
		pad: string,
		level: number,
	) {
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

	private breakStmt(
		stmt: Stmt & {
			type: "Break";
		},
		pad: string,
		level: number,
	) {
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

	private walkStmt(
		stmt: Stmt & {
			type: "Walk";
		},
		pad: string,
		level: number,
	) {
		const items = this.temp("items");
		const item = this.temp("item");
		const prob = this.temp("prob");
		return [
			`${pad}{`,
			`${pad}  const ${items} = __rt.iterate(${this.expr(stmt.collection)});`,
			`${pad}  for (const ${item} of ${items}) {`,
			`${pad}    const ${prob} = Math.min(__rt.num(${item}), 100) / 100;`,
			`${pad}    if (__rt.random() < ${prob}) {`,
			`${pad}      await __rt.assign(${quote(stmt.variable)}, async () => ${item}, "normal");`,
			...this.statements(stmt.body, level + 3),
			`${pad}    }`,
			`${pad}  }`,
			`${pad}}`,
		];
	}

	private importStmt(stmt: ImportStmt, pad: string, level: number) {
		if (this.inlineResolver === undefined) {
			return [
				`${pad}await __rt.importFaith(${quote(stmt.name)}, ${JSON.stringify(stmt.args)});`,
			];
		}

		return this.inlineResolver(stmt, level);
	}

	private exportStmt(stmt: ExportStmt, pad: string, level: number) {
		if (this.inlineResolver === undefined) {
			return [
				`${pad}await __rt.exportFaith(${quote(stmt.name)}, ${JSON.stringify(stmt.args)}, ${quoteNullable(stmt.alias)});`,
			];
		}

		return this.inlineResolver(stmt, level);
	}

	private assignStmt(
		stmt: Stmt & {
			type: "Assign";
		},
		pad: string,
	) {
		if (typeof stmt.target === "string") {
			return [
				`${pad}await __rt.assign(${quote(stmt.target)}, async () => ${this.expr(stmt.value)}, ${quote(stmt.kind)});`,
			];
		}
		if (stmt.target.type === "Member") {
			return [
				`${pad}await __rt.setProperty(${this.expr(stmt.target.target)}, ${quote(stmt.target.key)}, async () => ${this.expr(stmt.value)}, ${quote(stmt.kind)});`,
			];
		}
		return [
			`${pad}await __rt.setProperty(${this.expr(stmt.target.target)}, ${this.expr(stmt.target.index)}, async () => ${this.expr(stmt.value)}, ${quote(stmt.kind)});`,
		];
	}

	private functionDefStmt(
		stmt: Stmt & {
			type: "FunctionDef";
		},
		pad: string,
		level: number,
	) {
		return [
			`${pad}__rt.defineFunction(${quote(stmt.name)}, ${JSON.stringify(stmt.params)}, async (__rt) => {`,
			...this.statements(stmt.body, level + 1),
			`${pad}  return ${this.expr(stmt.returnExpr)};`,
			`${pad}});`,
		];
	}

	private expr(expr: Expr) {
		switch (expr.type) {
			case "Integer":
				return String(expr.value);
			case "String":
				return quote(expr.value);
			case "Array":
				return `[${expr.elements.map(element => this.expr(element)).join(", ")}]`;
			case "Object":
				return `({ ${expr.entries.map(entry => `${quote(entry.key)}: ${this.expr(entry.value)}`).join(", ")} })`;
			case "Index":
				return `__rt.index(${this.expr(expr.target)}, ${this.expr(expr.index)})`;
			case "Member":
				return `__rt.member(${this.expr(expr.target)}, ${quote(expr.key)})`;
			case "Call":
				return this.callExpr(expr);
			case "Summon":
				return `await __rt.summon(${quote(expr.code)}, [${expr.args.map(arg => this.expr(arg)).join(", ")}])`;
			case "Variable":
				return `__rt.get(${quote(expr.name)})`;
			case "BinOp":
				return `__rt.bin(${quote(expr.op)}, ${this.expr(expr.left)}, ${this.expr(expr.right)})`;
			case "UnaryOp":
				return `__rt.unary(${quote(expr.op)}, ${this.expr(expr.operand)})`;
			case "Lambda":
				return this.lambdaExpr(expr);
		}
	}

	private temp(name: string) {
		const value = `__faith_${name}_${this.tempId}`;
		this.tempId += 1;
		return value;
	}

	private callExpr(
		expr: Expr & {
			type: "Call";
		},
	) {
		if (expr.target.type === "Variable") {
			return `await __rt.callFunction(${quote(expr.target.name)}, [${expr.args.map(arg => this.expr(arg)).join(", ")}])`;
		}
		if (expr.target.type === "Member") {
			return `await __rt.callMember(${this.expr(expr.target.target)}, ${quote(expr.target.key)}, [${expr.args.map(arg => this.expr(arg)).join(", ")}])`;
		}
		if (expr.target.type === "Index") {
			return `await __rt.callMember(${this.expr(expr.target.target)}, ${this.expr(expr.target.index)}, [${expr.args.map(arg => this.expr(arg)).join(", ")}])`;
		}
		return `await __rt.callValue(${this.expr(expr.target)}, [${expr.args.map(arg => this.expr(arg)).join(", ")}])`;
	}

	private lambdaExpr(
		expr: Expr & {
			type: "Lambda";
		},
	) {
		const bodyStmts = this.statements(expr.body, 1);
		return `__rt.createLambda(${JSON.stringify(expr.params)}, async (__rt) => {
${bodyStmts.join("\n")}
  return ${this.expr(expr.returnExpr)};
})`;
	}
}
