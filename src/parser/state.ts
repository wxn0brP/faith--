import { Token, TokenKind } from "../tokens";

export class ParserState {
	private pos = 0;

	constructor(private readonly tokens: Token[]) {}

	consume(kind?: TokenKind): Token {
		const tok = this.peek();
		if (kind !== undefined && tok.kind !== kind) {
			throw new SyntaxError(
				`Expected ${kind}, got ${tok.kind}(${String(tok.value)})`,
			);
		}
		this.pos += 1;
		return tok;
	}

	consumeOptionalEnd(): void {
		this.skipNewlines();
		if (this.peek().kind === TokenKind.End) {
			this.consume(TokenKind.End);
		}
	}

	skipNewlines(): void {
		while (this.peek().kind === TokenKind.Newline) {
			this.consume(TokenKind.Newline);
		}
	}

	peekAt(offset: number): Token {
		return this.tokens[this.pos + offset];
	}

	peek(): Token {
		return this.tokens[this.pos];
	}
}
