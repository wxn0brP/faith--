import {
	ArrayExpr,
	Expr,
	LambdaExpr,
	ObjectExpr,
	Stmt,
	SummonExpr,
} from "../ast";
import { TokenKind } from "../tokens";
import { binOp, unaryOp } from "./nodes";
import { ParserState } from "./state";

export class ExpressionParser {
	constructor(private readonly state: ParserState) {}

	parseExpr() {
		let left = this.parseLogical();
		while (
			this.state.peek().kind === TokenKind.TildeEquals ||
			this.state.peek().kind === TokenKind.EqualsTilde ||
			this.state.peek().kind === TokenKind.TildeLess ||
			this.state.peek().kind === TokenKind.GreaterTilde
		) {
			const op = this.state.consume().kind;
			const opStr =
				op === TokenKind.TildeEquals
					? "~="
					: op === TokenKind.EqualsTilde
						? "=~"
						: op === TokenKind.TildeLess
							? "]["
							: "[]";
			left = binOp(opStr, left, this.parseLogical());
		}
		return left;
	}

	private parseLogical(): Expr {
		let left = this.parseAdditive();
		while (
			this.state.peek().kind === TokenKind.AmpersandAmpersand ||
			this.state.peek().kind === TokenKind.PipePipe
		) {
			const op = this.state.consume().kind;
			left = binOp(
				op === TokenKind.AmpersandAmpersand ? "&&" : "||",
				left,
				this.parseAdditive(),
			);
		}
		return left;
	}

	private parseAdditive(): Expr {
		let left = this.parseMultiplicative();
		while (
			this.state.peek().kind === TokenKind.Plus ||
			this.state.peek().kind === TokenKind.Minus ||
			this.state.peek().kind === TokenKind.TildeMinus ||
			this.state.peek().kind === TokenKind.DotDot
		) {
			const op = this.state.consume().kind;
			const opStr =
				op === TokenKind.Plus
					? "+"
					: op === TokenKind.Minus
						? "-"
						: op === TokenKind.DotDot
							? ".."
							: "~-";
			left = binOp(opStr, left, this.parseMultiplicative());
		}
		return left;
	}

	private parseMultiplicative(): Expr {
		let left = this.parseUnary();
		while (
			this.state.peek().kind === TokenKind.Star ||
			this.state.peek().kind === TokenKind.Slash ||
			this.state.peek().kind === TokenKind.Percent
		) {
			const op = this.state.consume().kind;
			const opStr =
				op === TokenKind.Star ? "*" : op === TokenKind.Slash ? "/" : "%";
			left = binOp(opStr, left, this.parseUnary());
		}
		return left;
	}

	private parseUnary(): Expr {
		if (this.state.peek().kind === TokenKind.Bang) {
			this.state.consume(TokenKind.Bang);
			return unaryOp(">", this.parseUnary());
		}
		if (this.state.peek().kind === TokenKind.Minus) {
			this.state.consume(TokenKind.Minus);
			return unaryOp("-", this.parseUnary());
		}

		return this.parsePostfix(this.parsePrimary());
	}

	parsePostfix(node: Expr) {
		while (true) {
			if (this.state.peek().kind === TokenKind.LBracket) {
				this.state.consume(TokenKind.LBracket);
				const index = this.parseExpr();
				this.state.consume(TokenKind.RBracket);
				node = {
					type: "Index",
					target: node,
					index,
				};
				continue;
			}
			if (this.state.peek().kind === TokenKind.Dot) {
				this.state.consume(TokenKind.Dot);
				const key = String(this.state.consume(TokenKind.Identifier).value);
				node = {
					type: "Member",
					target: node,
					key,
				};
				continue;
			}
			if (this.state.peek().kind === TokenKind.LParen) {
				node = this.parseCall(node);
				continue;
			}
			return node;
		}
	}

	private parsePrimary(): Expr {
		const tok = this.state.peek();
		switch (tok.kind) {
			case TokenKind.Integer:
				this.state.consume(TokenKind.Integer);
				return {
					type: "Integer",
					value: Number(tok.value),
				};
			case TokenKind.String:
				this.state.consume(TokenKind.String);
				return {
					type: "String",
					value: String(tok.value),
				};
			case TokenKind.Identifier:
				this.state.consume(TokenKind.Identifier);
				if (tok.value === "crimson") {
					return {
						type: "Integer",
						value: 1,
					};
				}
				if (tok.value === "hollow") {
					return {
						type: "Integer",
						value: 0,
					};
				}
				return {
					type: "Variable",
					name: String(tok.value),
				};
			case TokenKind.Summon:
				return this.parseSummonExpr();
			case TokenKind.Graph:
				return this.parseLambda();
			case TokenKind.LBracket:
				return this.parseArrayLiteral();
			case TokenKind.LParen: {
				this.state.consume(TokenKind.LParen);
				const expr = this.parseExpr();
				this.state.consume(TokenKind.RParen);
				return expr;
			}
			default:
				throw new SyntaxError(
					`Unexpected token: ${tok.kind}(${String(tok.value)}) at ${tok.line}:${tok.column}`,
				);
		}
	}

	private parseArrayLiteral(): ArrayExpr | ObjectExpr {
		this.state.consume(TokenKind.LBracket);
		const elements: Expr[] = [];
		if (this.state.peek().kind !== TokenKind.RBracket) {
			if (
				this.state.peek().kind === TokenKind.String &&
				this.state.peekAt(1).kind === TokenKind.Colon
			) {
				return this.parseObjectLiteral();
			}
			elements.push(this.parseExpr());
			while (this.state.peek().kind === TokenKind.Comma) {
				this.state.consume(TokenKind.Comma);
				elements.push(this.parseExpr());
			}
		}
		this.state.consume(TokenKind.RBracket);
		return {
			type: "Array",
			elements,
		};
	}

	private parseObjectLiteral(): ObjectExpr {
		const entries: ObjectExpr["entries"] = [];
		while (this.state.peek().kind !== TokenKind.RBracket) {
			const key = String(this.state.consume(TokenKind.String).value);
			this.state.consume(TokenKind.Colon);
			const value = this.parseExpr();
			entries.push({
				key,
				value,
			});
			if (this.state.peek().kind !== TokenKind.Comma) {
				break;
			}
			this.state.consume(TokenKind.Comma);
		}
		this.state.consume(TokenKind.RBracket);
		return {
			type: "Object",
			entries,
		};
	}

	private parseCall(target: Expr): Expr {
		this.state.consume(TokenKind.LParen);
		const args: Expr[] = [];
		if (this.state.peek().kind !== TokenKind.RParen) {
			args.push(this.parseExpr());
			while (this.state.peek().kind === TokenKind.Comma) {
				this.state.consume(TokenKind.Comma);
				args.push(this.parseExpr());
			}
		}
		this.state.consume(TokenKind.RParen);
		return {
			type: "Call",
			target,
			args,
		};
	}

	parseSummonExpr(): SummonExpr {
		this.state.consume(TokenKind.Summon);
		const code = this.state.consume(TokenKind.String);
		const args = this.parseInlineArgs();
		return {
			type: "Summon",
			code: String(code.value),
			args,
		};
	}

	parseLambda(): LambdaExpr {
		this.state.consume(TokenKind.Graph);
		const params: string[] = [];
		while (
			this.state.peek().kind !== TokenKind.Newline &&
			this.state.peek().kind !== TokenKind.End &&
			this.state.peek().kind !== TokenKind.Eof &&
			this.state.peek().kind !== TokenKind.Comma
		) {
			params.push(String(this.state.consume(TokenKind.Identifier).value));
		}

		if (this.state.peek().kind === TokenKind.Comma) {
			this.state.consume(TokenKind.Comma);
			const returnExpr = this.parseExpr();
			return {
				type: "Lambda",
				params,
				body: [],
				returnExpr,
			};
		}

		this.state.skipNewlines();
		const body: Stmt[] = [];
		let returnExpr: Expr | null = null;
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
			const expr = this.parseExpr();
			this.state.skipNewlines();
			if (
				this.state.peek().kind === TokenKind.End ||
				this.state.peek().kind === TokenKind.Eof
			) {
				returnExpr = expr;
				break;
			}
			body.push({
				type: "ExprStmt",
				expr,
			});
		}
		if (returnExpr === null) {
			const tok = this.state.peek();
			throw new SyntaxError(
				`Lambda requires a return expression at ${tok.line}:${tok.column}`,
			);
		}
		return {
			type: "Lambda",
			params,
			body,
			returnExpr,
		};
	}

	private parseInlineArgs(): Expr[] {
		const args: Expr[] = [];
		while (!isInlineArgTerminator(this.state.peek().kind)) {
			args.push(this.parseExpr());
		}
		return args;
	}
}

function isInlineArgTerminator(kind: TokenKind) {
	return (
		kind === TokenKind.Newline ||
		kind === TokenKind.End ||
		kind === TokenKind.Eof ||
		kind === TokenKind.RParen ||
		kind === TokenKind.RBracket ||
		kind === TokenKind.Comma
	);
}
