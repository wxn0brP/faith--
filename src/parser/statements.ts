import { AssignKind, ExportStmt, FunctionDefStmt, ImportStmt, Stmt } from "../ast";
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
			case TokenKind.If:
				return this.parseIf();
			case TokenKind.Else:
				return this.parseElse();
			case TokenKind.Loop:
				return this.parseLoop();
			case TokenKind.Switch:
				return this.parseSwitch();
			case TokenKind.Break:
				return this.parseBreak();
			case TokenKind.Print:
				return this.parsePrint();
			case TokenKind.Read:
				return this.parseReadStmt();
			case TokenKind.Summon:
				return this.parseSummonStmt();
			case TokenKind.Import:
				return this.parseImport();
			case TokenKind.Export:
				return this.parseExport();
			case TokenKind.Exit:
				return this.parseExit();
			case TokenKind.Identifier:
				return this.parseAssign();
			default:
				throw new SyntaxError(`Unexpected token: ${tok.kind}(${String(tok.value)})`);
		}
	}

	private parseIf(): Stmt {
		this.state.consume(TokenKind.If);
		const expr = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return { type: "If", expr, body };
	}

	private parseElse(): Stmt {
		this.state.consume(TokenKind.Else);
		const expr = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return { type: "Else", expr, body };
	}

	private parseLoop(): Stmt {
		this.state.consume(TokenKind.Loop);
		const expr = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return { type: "Loop", expr, body };
	}

	private parseSwitch(): Stmt {
		this.state.consume(TokenKind.Switch);
		const expr = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return { type: "Switch", expr, body };
	}

	private parseBreak(): Stmt {
		this.state.consume(TokenKind.Break);
		const expr = this.expressions.parseExpr();
		const body = this.parseBody();
		this.state.consumeOptionalEnd();
		return { type: "Break", expr, body };
	}

	private parseBody(): Stmt[] {
		const body: Stmt[] = [];
		while (this.state.peek().kind !== TokenKind.End && this.state.peek().kind !== TokenKind.Eof) {
			this.state.skipNewlines();
			if (this.state.peek().kind === TokenKind.End || this.state.peek().kind === TokenKind.Eof) {
				break;
			}
			body.push(this.parseStmt());
		}
		return body;
	}

	private parseFunctionBody(): { body: Stmt[]; returnExpr: FunctionDefStmt["returnExpr"] } {
		const body: Stmt[] = [];
		while (this.state.peek().kind !== TokenKind.End && this.state.peek().kind !== TokenKind.Eof) {
			this.state.skipNewlines();
			if (this.state.peek().kind === TokenKind.End || this.state.peek().kind === TokenKind.Eof) {
				break;
			}
			if (!this.nextTokenStartsStatement()) {
				const returnExpr = this.expressions.parseExpr();
				this.state.skipNewlines();
				return { body, returnExpr };
			}
			body.push(this.parseStmt());
		}

		throw new SyntaxError("Function graph requires a final return expression before end");
	}

	private nextTokenStartsStatement(): boolean {
		const kind = this.state.peek().kind;
		if (kind === TokenKind.Identifier) {
			return isAssignmentToken(this.state.peekAt(1).kind);
		}
		return (
			kind === TokenKind.Graph ||
			kind === TokenKind.If ||
			kind === TokenKind.Else ||
			kind === TokenKind.Loop ||
			kind === TokenKind.Switch ||
			kind === TokenKind.Break ||
			kind === TokenKind.Print ||
			kind === TokenKind.Summon ||
			kind === TokenKind.Import ||
			kind === TokenKind.Export ||
			kind === TokenKind.Exit
		);
	}

	private parsePrint(): Stmt {
		this.state.consume(TokenKind.Print);
		this.state.consume(TokenKind.LParen);
		const expr = this.expressions.parseExpr();
		this.state.consume(TokenKind.RParen);
		return { type: "Print", expr };
	}

	private parseReadStmt(): Stmt {
		const read = this.expressions.parseReadExpr();
		return { type: "ReadStmt", prompt: read.prompt };
	}

	private parseSummonStmt(): Stmt {
		const summon = this.expressions.parseSummonExpr();
		return { type: "SummonStmt", code: summon.code, args: summon.args };
	}

	private parseImport(): ImportStmt {
		this.state.consume(TokenKind.Import);
		const first = this.state.consume(TokenKind.Identifier);
		const parts = [String(first.value)];
		while (this.state.peek().kind === TokenKind.Dot) {
			this.state.consume(TokenKind.Dot);
			parts.push(String(this.state.consume(TokenKind.Identifier).value));
		}

		const args: number[] = [];
		while (this.state.peek().kind === TokenKind.Integer) {
			args.push(Number(this.state.consume(TokenKind.Integer).value));
		}

		return { type: "Import", name: parts.join("."), args };
	}

	private parseExport(): ExportStmt {
		this.state.consume(TokenKind.Export);
		const first = this.state.consume(TokenKind.Identifier);
		const parts = [String(first.value)];
		while (this.state.peek().kind === TokenKind.Dot) {
			this.state.consume(TokenKind.Dot);
			parts.push(String(this.state.consume(TokenKind.Identifier).value));
		}

		const args: number[] = [];
		while (this.state.peek().kind === TokenKind.Integer) {
			args.push(Number(this.state.consume(TokenKind.Integer).value));
		}

		return { type: "Export", name: parts.join("."), args };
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
		return { type: "FunctionDef", name, params, body, returnExpr };
	}

	private parseExit(): Stmt {
		this.state.consume(TokenKind.Exit);
		this.state.consume(TokenKind.LParen);
		const expr = this.expressions.parseExpr();
		this.state.consume(TokenKind.RParen);
		return { type: "Exit", expr };
	}

	private parseAssign(): Stmt {
		const name = String(this.state.consume(TokenKind.Identifier).value);
		let kind: AssignKind;
		const tok = this.state.peek();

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
			throw new SyntaxError(`Expected assignment, got ${tok.kind}(${String(tok.value)})`);
		}

		return { type: "Assign", target: name, value: this.expressions.parseExpr(), kind };
	}
}

function isAssignmentToken(kind: TokenKind): boolean {
	return (
		kind === TokenKind.Equals ||
		kind === TokenKind.ColonEquals ||
		kind === TokenKind.ColonEqualsQuestion ||
		kind === TokenKind.EqualsQuestion
	);
}
