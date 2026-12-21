import {
	AssignKind,
	AssignTarget,
	Expr,
	ExportStmt,
	FunctionDefStmt,
	ImportStmt,
	Stmt,
} from "../ast";
import { TokenKind } from "../tokens";
import { ExpressionParser } from "./expressions";
import { ParserState } from "./state";

export class StatementParser {
	private readonly expressions: ExpressionParser;

	constructor(private readonly state: ParserState) {
		this.expressions = new ExpressionParser(state);
	}

	parseStmt(): Stmt {
		const tok = this.state.peek();
		switch (tok.kind) {
			case TokenKind.Newline:
				this.state.skipNewlines();
				return this.parseStmt();
			case TokenKind.Graph:
				return this.parseFunctionDef();
			case TokenKind.Give:
				return this.parseGive();
			case TokenKind.If:
				return this.parseIf();
			case TokenKind.Doubt:
				return this.parseDoubt();
			case TokenKind.Else:
				return this.parseElse();
			case TokenKind.Loop:
				return this.parseLoop();
			case TokenKind.Switch:
				return this.parseSwitch();
			case TokenKind.Break:
				return this.parseBreak();
			case TokenKind.Walk:
				return this.parseWalk();
			case TokenKind.Summon:
				return this.parseSummonStmt();
			case TokenKind.Import:
				return this.parseImport();
			case TokenKind.Export:
				return this.parseExport();
			case TokenKind.Identifier:
				return this.parseIdentifierStmt();
			default:
				throw new SyntaxError(
					`Unexpected token: ${tok.kind}(${String(tok.value)}) at ${tok.line}:${tok.column}`,
				);
		}
	}

	private parseGive(): Stmt {
		this.state.consume(TokenKind.Give);
		return {
			type: "Give",
			expr: this.expressions.parseExpr(),
		};
	}

	private parseIf(): Stmt {
		this.state.consume(TokenKind.If);
		const expr = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return {
			type: "If",
			expr,
			body,
		};
	}

	private parseDoubt(): Stmt {
		this.state.consume(TokenKind.Doubt);
		const expr = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return {
			type: "Doubt",
			expr,
			body,
		};
	}

	private parseElse(): Stmt {
		this.state.consume(TokenKind.Else);
		const expr = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return {
			type: "Else",
			expr,
			body,
		};
	}

	private parseLoop(): Stmt {
		this.state.consume(TokenKind.Loop);
		const expr = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return {
			type: "Loop",
			expr,
			body,
		};
	}

	private parseSwitch(): Stmt {
		this.state.consume(TokenKind.Switch);
		const expr = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return {
			type: "Switch",
			expr,
			body,
		};
	}

	private parseBreak(): Stmt {
		this.state.consume(TokenKind.Break);
		const expr = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return {
			type: "Break",
			expr,
			body,
		};
	}

	private parseWalk(): Stmt {
		this.state.consume(TokenKind.Walk);
		const variable = String(this.state.consume(TokenKind.Identifier).value);
		const collection = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return {
			type: "Walk",
			variable,
			collection,
			body,
		};
	}

	private parseBody() {
		const body = [];
		while (
			this.state.peek().kind !== TokenKind.End &&
			this.state.peek().kind !== TokenKind.Eof
		) {
			this.state.skipNewlines();
			if (
				this.state.peek().kind === TokenKind.End ||
				this.state.peek().kind === TokenKind.Eof
			) {
				break;
			}
			body.push(this.parseStmt());
		}
		return body;
	}

	private parseFunctionBody(): {
		body;
		returnExpr: FunctionDefStmt["returnExpr"];
	} {
		const body = [];
		while (
			this.state.peek().kind !== TokenKind.End &&
			this.state.peek().kind !== TokenKind.Eof
		) {
			this.state.skipNewlines();
			if (
				this.state.peek().kind === TokenKind.End ||
				this.state.peek().kind === TokenKind.Eof
			) {
				break;
			}
			if (this.state.peek().kind === TokenKind.Identifier) {
				const stmtOrReturn = this.parseIdentifierFunctionLine();
				if (stmtOrReturn.type === "return") {
					return {
						body,
						returnExpr: stmtOrReturn.expr,
					};
				}
				body.push(stmtOrReturn.stmt);
				continue;
			}
			if (!this.nextTokenStartsStatement()) {
				const returnExpr = this.expressions.parseExpr();
				this.state.skipNewlines();
				return {
					body,
					returnExpr,
				};
			}
			body.push(this.parseStmt());
		}

		const tok = this.state.peek();
		if (body[body.length - 1]?.type === "Give") {
			return {
				body,
				returnExpr: {
					type: "Integer",
					value: 0,
				},
			};
		}
		throw new SyntaxError(
			`Function graph requires a final return expression before end at ${tok.line}:${tok.column}`,
		);
	}

	private nextTokenStartsStatement() {
		const kind = this.state.peek().kind;
		if (kind === TokenKind.Identifier) {
			return true;
		}
		return (
			kind === TokenKind.Graph ||
			kind === TokenKind.If ||
			kind === TokenKind.Doubt ||
			kind === TokenKind.Else ||
			kind === TokenKind.Loop ||
			kind === TokenKind.Switch ||
			kind === TokenKind.Break ||
			kind === TokenKind.Give ||
			kind === TokenKind.Summon ||
			kind === TokenKind.Import ||
			kind === TokenKind.Export
		);
	}

	private parseSummonStmt(): Stmt {
		const summon = this.expressions.parseSummonExpr();
		return {
			type: "SummonStmt",
			code: summon.code,
			args: summon.args,
		};
	}

	private parseImport(): ImportStmt {
		this.state.consume(TokenKind.Import);
		const first = this.state.consume(TokenKind.Identifier);
		const parts = [
			String(first.value),
		];
		while (this.state.peek().kind === TokenKind.Dot) {
			this.state.consume(TokenKind.Dot);
			parts.push(String(this.state.consume(TokenKind.Identifier).value));
		}

		const args: number[] = [];
		while (this.state.peek().kind === TokenKind.Integer) {
			args.push(Number(this.state.consume(TokenKind.Integer).value));
		}

		return {
			type: "Import",
			name: parts.join("."),
			args,
		};
	}

	private parseExport(): ExportStmt {
		this.state.consume(TokenKind.Export);
		const first = this.state.consume(TokenKind.Identifier);
		const parts = [
			String(first.value),
		];
		while (this.state.peek().kind === TokenKind.Dot) {
			this.state.consume(TokenKind.Dot);
			parts.push(String(this.state.consume(TokenKind.Identifier).value));
		}

		const args: number[] = [];
		while (this.state.peek().kind === TokenKind.Integer) {
			args.push(Number(this.state.consume(TokenKind.Integer).value));
		}

		const alias =
			this.state.peek().kind === TokenKind.Identifier
				? String(this.state.consume(TokenKind.Identifier).value)
				: null;
		return {
			type: "Export",
			name: parts.join("."),
			args,
			alias,
		};
	}

	private parseFunctionDef(): FunctionDefStmt {
		this.state.consume(TokenKind.Graph);
		const name = String(this.state.consume(TokenKind.Identifier).value);
		const params: string[] = [];
		while (
			this.state.peek().kind !== TokenKind.Newline &&
			this.state.peek().kind !== TokenKind.End &&
			this.state.peek().kind !== TokenKind.Eof
		) {
			params.push(String(this.state.consume(TokenKind.Identifier).value));
		}
		this.state.skipNewlines();
		const { body, returnExpr } = this.parseFunctionBody();
		this.state.consume(TokenKind.End);
		return {
			type: "FunctionDef",
			name,
			params,
			body,
			returnExpr,
		};
	}

	private parseIdentifierStmt(): Stmt {
		const expr = this.expressions.parseExpr();
		if (isAssignmentToken(this.state.peek().kind)) {
			return this.parseAssignFromTarget(expr);
		}
		return {
			type: "ExprStmt",
			expr,
		};
	}

	private parseAssignFromTarget(expr: Expr): Stmt {
		const target = this.assignTargetFromExpr(expr);
		const tok = this.state.peek();
		let kind: AssignKind;

		if (tok.kind === TokenKind.Equals) {
			this.state.consume(TokenKind.Equals);
			kind = "normal";
		} else if (tok.kind === TokenKind.ColonEquals) {
			this.state.consume(TokenKind.ColonEquals);
			kind = "sticky";
		} else if (tok.kind === TokenKind.ColonEqualsQuestion) {
			this.state.consume(TokenKind.ColonEqualsQuestion);
			kind = "unstable";
		} else if (tok.kind === TokenKind.EqualsQuestion) {
			this.state.consume(TokenKind.EqualsQuestion);
			kind = "maybe";
		} else {
			throw new SyntaxError(
				`Expected assignment, got ${tok.kind}(${String(tok.value)}) at ${tok.line}:${tok.column}`,
			);
		}

		return {
			type: "Assign",
			target,
			value: this.expressions.parseExpr(),
			kind,
		};
	}

	private parseIdentifierFunctionLine():
		| {
				type: "stmt";
				stmt: Stmt;
		  }
		| {
				type: "return";
				expr: Expr;
		  } {
		const expr = this.expressions.parseExpr();
		if (isAssignmentToken(this.state.peek().kind)) {
			return {
				type: "stmt",
				stmt: this.parseAssignFromTarget(expr),
			};
		}
		this.state.skipNewlines();
		if (this.state.peek().kind === TokenKind.End || expr.type !== "Call") {
			return {
				type: "return",
				expr,
			};
		}
		return {
			type: "stmt",
			stmt: {
				type: "ExprStmt",
				expr,
			},
		};
	}

	private assignTargetFromExpr(expr: Expr): AssignTarget {
		if (expr.type === "Variable") {
			return expr.name;
		}
		if (expr.type === "Index" || expr.type === "Member") {
			return expr;
		}
		const tok = this.state.peek();
		throw new SyntaxError(
			`Invalid assignment target at ${tok.line}:${tok.column}`,
		);
	}
}

function isAssignmentToken(kind: TokenKind) {
	return (
		kind === TokenKind.Equals ||
		kind === TokenKind.ColonEquals ||
		kind === TokenKind.ColonEqualsQuestion ||
		kind === TokenKind.EqualsQuestion
	);
}
