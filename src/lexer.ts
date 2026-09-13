import { KEYWORDS, Token, TokenKind, token } from "./tokens";

export function tokenize(source: string): Token[] {
	const tokens: Token[] = [];
	let i = 0;
	let bracketDepth = 0;

	while (i < source.length) {
		const ch = source[i];

		if (ch === " " || ch === "\t") {
			i += 1;
			continue;
		}

		if (ch === "\n" || ch === "\r") {
			tokens.push(token(TokenKind.Newline));
			i += ch === "\r" && source[i + 1] === "\n" ? 2 : 1;
			continue;
		}

		if (ch === "#") {
			while (i < source.length && source[i] !== "\n") {
				i += 1;
			}
			continue;
		}

		if (isDigit(ch)) {
			let j = i;
			while (j < source.length && isDigit(source[j])) {
				j += 1;
			}
			tokens.push(token(TokenKind.Integer, Number(source.slice(i, j))));
			i = j;
			continue;
		}

		if (isIdentifierStart(ch)) {
			let j = i;
			while (j < source.length && isIdentifierPart(source[j])) {
				j += 1;
			}
			const word = source.slice(i, j);
			const kind = KEYWORDS[word] ?? TokenKind.Identifier;
			tokens.push(token(kind, kind === TokenKind.Identifier ? word : null));
			i = j;
			continue;
		}

		if (ch === "(") {
			tokens.push(token(TokenKind.LParen));
			i += 1;
			continue;
		}

		if (ch === ")") {
			tokens.push(token(TokenKind.RParen));
			i += 1;
			continue;
		}

		if (ch === "~" && i + 1 < source.length) {
			if (source[i + 1] === "=") {
				tokens.push(token(TokenKind.TildeEquals));
				i += 2;
				continue;
			}
			if (source[i + 1] === "<") {
				tokens.push(token(TokenKind.TildeLess));
				i += 2;
				continue;
			}
			if (source[i + 1] === "-") {
				tokens.push(token(TokenKind.TildeMinus));
				i += 2;
				continue;
			}
		}

		if (ch === ">" && i + 1 < source.length && source[i + 1] === "~") {
			tokens.push(token(TokenKind.GreaterTilde));
			i += 2;
			continue;
		}

		if (ch === "&" && i + 1 < source.length && source[i + 1] === "&") {
			tokens.push(token(TokenKind.AmpersandAmpersand));
			i += 2;
			continue;
		}

		if (ch === "|" && i + 1 < source.length && source[i + 1] === "|") {
			tokens.push(token(TokenKind.PipePipe));
			i += 2;
			continue;
		}

		if (ch === "=" && i + 1 < source.length && source[i + 1] === ":") {
			if (i + 2 < source.length && source[i + 2] === "?") {
				tokens.push(token(TokenKind.ColonEqualsQuestion));
				i += 3;
			} else {
				tokens.push(token(TokenKind.ColonEquals));
				i += 2;
			}
			continue;
		}

		if (ch === "=" && i + 1 < source.length && source[i + 1] === "~") {
			tokens.push(token(TokenKind.EqualsTilde));
			i += 2;
			continue;
		}

		if (ch === "=" && i + 1 < source.length && source[i + 1] === "?") {
			tokens.push(token(TokenKind.EqualsQuestion));
			i += 2;
			continue;
		}

		if (ch === "=") {
			tokens.push(token(TokenKind.Equals));
			i += 1;
			continue;
		}

		if (ch === "+") {
			tokens.push(token(TokenKind.Plus));
			i += 1;
			continue;
		}

		if (ch === "-") {
			tokens.push(token(TokenKind.Minus));
			i += 1;
			continue;
		}

		if (ch === "*") {
			tokens.push(token(TokenKind.Star));
			i += 1;
			continue;
		}

		if (ch === "/") {
			tokens.push(token(TokenKind.Slash));
			i += 1;
			continue;
		}

		if (ch === ">") {
			tokens.push(token(TokenKind.Bang));
			i += 1;
			continue;
		}

		if (ch === "." && i + 1 < source.length && source[i + 1] === ".") {
			tokens.push(token(TokenKind.DotDot));
			i += 2;
			continue;
		}

		if (ch === ".") {
			tokens.push(token(TokenKind.Dot));
			i += 1;
			continue;
		}

		if (ch === "'") {
			i += 1;
			const start = i;
			while (i < source.length && source[i] !== "'") {
				i += 1;
			}
			if (i >= source.length) {
				throw new SyntaxError("Unterminated string literal");
			}
			tokens.push(token(TokenKind.String, source.slice(start, i)));
			i += 1;
			continue;
		}

		if (ch === "]" && i + 1 < source.length && source[i + 1] === "[") {
			if (bracketDepth > 0) {
				tokens.push(token(TokenKind.RBracket));
				bracketDepth -= 1;
				tokens.push(token(TokenKind.LBracket));
				bracketDepth += 1;
				i += 2;
			} else {
				tokens.push(token(TokenKind.TildeLess));
				i += 2;
			}
			continue;
		}

		if (ch === "[" && i + 1 < source.length && source[i + 1] === "]") {
			tokens.push(token(TokenKind.GreaterTilde));
			i += 2;
			continue;
		}

		if (ch === "[") {
			tokens.push(token(TokenKind.LBracket));
			bracketDepth += 1;
			i += 1;
			continue;
		}

		if (ch === "]") {
			tokens.push(token(TokenKind.RBracket));
			bracketDepth -= 1;
			i += 1;
			continue;
		}

		if (ch === ",") {
			tokens.push(token(TokenKind.Comma));
			i += 1;
			continue;
		}

		if (ch === ":") {
			tokens.push(token(TokenKind.Colon));
			i += 1;
			continue;
		}

		if (ch === "{") {
			tokens.push(token(TokenKind.End));
			i += 1;
			continue;
		}

		throw new SyntaxError(`Unexpected character: ${JSON.stringify(ch)}`);
	}

	tokens.push(token(TokenKind.Eof));
	return tokens;
}

function isDigit(ch: string): boolean {
	return ch >= "0" && ch <= "9";
}

function isIdentifierStart(ch: string): boolean {
	return (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_";
}

function isIdentifierPart(ch: string): boolean {
	return isIdentifierStart(ch) || isDigit(ch);
}
