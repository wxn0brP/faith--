import { Token, TokenKind } from "../tokens";

export class ParserState {
	private pos = 0;

	constructor(private readonly tokens: Token[]) {}

	consume(kind?: TokenKind) {
		const tok = this.peek();
		if (kind !== undefined && tok.kind !== kind) {
			throw new SyntaxError(
				`Expected ${kind}, got ${tok.kind}(${String(tok.value)}) at ${tok.line}:${tok.column}`,
			);
		}
		this.pos += 1;
		return tok;
	}

	consumeOptionalEnd() {
		this.skipNewlines();
		if (this.peek().kind === TokenKind.End) {
			this.consume(TokenKind.End);
		}
	}

	skipNewlines() {
		while (this.peek().kind === TokenKind.Newline) {
			this.consume(TokenKind.Newline);
		}
	}

	peekAt(offset: number) {
		return this.tokens[this.pos + offset];
	}

	peek() {
		return this.tokens[this.pos];
	}
}
