import { ArrayExpr, Expr, ReadExpr, SummonExpr } from "../ast";
import { TokenKind } from "../tokens";
import { binOp, unaryOp } from "./nodes";
import { ParserState } from "./state";

export class ExpressionParser {
	constructor(private readonly state: ParserState) {}

	parseExpr(): Expr {
		return this.parseSemanticDrift();
	}

	parseReadExpr(): ReadExpr {
		this.state.consume(TokenKind.Read);
		this.state.consume(TokenKind.LParen);
		let prompt: string | null = null;
		if (this.state.peek().kind === TokenKind.String) {
			prompt = String(this.state.consume(TokenKind.String).value);
		}
		this.state.consume(TokenKind.RParen);
		return { type: "Read", prompt };
	}

	private parseSemanticDrift(): Expr {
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
		while (this.state.peek().kind === TokenKind.AmpersandAmpersand || this.state.peek().kind === TokenKind.PipePipe) {
			const op = this.state.consume().kind;
			left = binOp(op === TokenKind.AmpersandAmpersand ? "&&" : "||", left, this.parseAdditive());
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
				op === TokenKind.Plus ? "+" : op === TokenKind.Minus ? "-" : op === TokenKind.DotDot ? ".." : "~-";
			left = binOp(opStr, left, this.parseMultiplicative());
		}
		return left;
	}

	private parseMultiplicative(): Expr {
		let left = this.parseUnary();
		while (this.state.peek().kind === TokenKind.Star || this.state.peek().kind === TokenKind.Slash) {
			const op = this.state.consume().kind;
			left = binOp(op === TokenKind.Star ? "*" : "/", left, this.parseUnary());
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

		let node = this.parsePrimary();
		while (this.state.peek().kind === TokenKind.LBracket) {
			this.state.consume(TokenKind.LBracket);
			const index = this.parseExpr();
			this.state.consume(TokenKind.RBracket);
			node = { type: "Index", target: node, index };
		}
		return node;
	}

	private parsePrimary(): Expr {
		const tok = this.state.peek();
		switch (tok.kind) {
			case TokenKind.Integer:
				this.state.consume(TokenKind.Integer);
				return { type: "Integer", value: Number(tok.value) };
			case TokenKind.String:
				this.state.consume(TokenKind.String);
				return { type: "String", value: String(tok.value) };
			case TokenKind.Identifier:
				this.state.consume(TokenKind.Identifier);
				if (tok.value === "crimson") {
					return { type: "Integer", value: 1 };
				}
				if (tok.value === "hollow") {
					return { type: "Integer", value: 0 };
				}
				if (this.state.peek().kind === TokenKind.LParen) {
					return this.parseCall(String(tok.value));
				}
				return { type: "Variable", name: String(tok.value) };
			case TokenKind.Read:
				return this.parseReadExpr();
			case TokenKind.Summon:
				return this.parseSummonExpr();
			case TokenKind.LBracket:
				return this.parseArrayLiteral();
			case TokenKind.LParen: {
				this.state.consume(TokenKind.LParen);
				const expr = this.parseExpr();
				this.state.consume(TokenKind.RParen);
				return expr;
			}
			default:
				throw new SyntaxError(`Unexpected token: ${tok.kind}(${String(tok.value)})`);
		}
	}

	private parseArrayLiteral(): ArrayExpr {
		this.state.consume(TokenKind.LBracket);
		const elements: Expr[] = [];
		if (this.state.peek().kind !== TokenKind.RBracket) {
			elements.push(this.parseExpr());
			while (this.state.peek().kind === TokenKind.Comma) {
				this.state.consume(TokenKind.Comma);
				elements.push(this.parseExpr());
			}
		}
		this.state.consume(TokenKind.RBracket);
		return { type: "Array", elements };
	}

	private parseCall(name: string): Expr {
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
		return { type: "Call", name, args };
	}

	parseSummonExpr(): SummonExpr {
		this.state.consume(TokenKind.Summon);
		const code = this.state.consume(TokenKind.String);
		const args = this.parseInlineArgs();
		return { type: "Summon", code: String(code.value), args };
	}

	private parseInlineArgs(): Expr[] {
		const args: Expr[] = [];
		while (!isInlineArgTerminator(this.state.peek().kind)) {
			args.push(this.parseExpr());
		}
		return args;
	}
}

function isInlineArgTerminator(kind: TokenKind): boolean {
	return (
		kind === TokenKind.Newline ||
		kind === TokenKind.End ||
		kind === TokenKind.Eof ||
		kind === TokenKind.RParen ||
		kind === TokenKind.RBracket ||
		kind === TokenKind.Comma
	);
}
