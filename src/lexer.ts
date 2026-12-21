import { KEYWORDS, Token, TokenKind, token } from "./tokens";

export function tokenize(source: string) {
	const tokens: Token[] = [];
	let i = 0;
	let bracketDepth = 0;
	let line = 1;
	let column = 1;

	while (i < source.length) {
		const ch = source[i];

		if (ch === " " || ch === "\t") {
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "\n" || ch === "\r") {
			tokens.push(token(TokenKind.Newline, null, line, column));
			if (ch === "\r" && source[i + 1] === "\n") {
				i += 2;
			} else {
				i += 1;
			}
			line += 1;
			column = 1;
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
			tokens.push(
				token(TokenKind.Integer, Number(source.slice(i, j)), line, column),
			);
			column += j - i;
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
			tokens.push(
				token(kind, kind === TokenKind.Identifier ? word : null, line, column),
			);
			column += j - i;
			i = j;
			continue;
		}

		if (ch === "(") {
			tokens.push(token(TokenKind.LParen, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === ")") {
			tokens.push(token(TokenKind.RParen, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "~" && i + 1 < source.length) {
			if (source[i + 1] === "=") {
				tokens.push(token(TokenKind.TildeEquals, null, line, column));
				i += 2;
				column += 2;
				continue;
			}
			if (source[i + 1] === "<") {
				tokens.push(token(TokenKind.TildeLess, null, line, column));
				i += 2;
				column += 2;
				continue;
			}
			if (source[i + 1] === "-") {
				tokens.push(token(TokenKind.TildeMinus, null, line, column));
				i += 2;
				column += 2;
				continue;
			}
		}

		if (ch === ">" && i + 1 < source.length && source[i + 1] === "~") {
			tokens.push(token(TokenKind.GreaterTilde, null, line, column));
			i += 2;
			column += 2;
			continue;
		}

		if (ch === "&" && i + 1 < source.length && source[i + 1] === "&") {
			tokens.push(token(TokenKind.AmpersandAmpersand, null, line, column));
			i += 2;
			column += 2;
			continue;
		}

		if (ch === "|" && i + 1 < source.length && source[i + 1] === "|") {
			tokens.push(token(TokenKind.PipePipe, null, line, column));
			i += 2;
			column += 2;
			continue;
		}

		if (ch === "=" && i + 1 < source.length && source[i + 1] === ":") {
			if (i + 2 < source.length && source[i + 2] === "?") {
				tokens.push(token(TokenKind.ColonEqualsQuestion, null, line, column));
				i += 3;
				column += 3;
			} else {
				tokens.push(token(TokenKind.ColonEquals, null, line, column));
				i += 2;
				column += 2;
			}
			continue;
		}

		if (ch === "=" && i + 1 < source.length && source[i + 1] === "~") {
			tokens.push(token(TokenKind.EqualsTilde, null, line, column));
			i += 2;
			column += 2;
			continue;
		}

		if (ch === "=" && i + 1 < source.length && source[i + 1] === "?") {
			tokens.push(token(TokenKind.EqualsQuestion, null, line, column));
			i += 2;
			column += 2;
			continue;
		}

		if (ch === "=") {
			tokens.push(token(TokenKind.Equals, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "+") {
			tokens.push(token(TokenKind.Plus, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "-") {
			tokens.push(token(TokenKind.Minus, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "*") {
			tokens.push(token(TokenKind.Star, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "/") {
			tokens.push(token(TokenKind.Slash, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "%") {
			tokens.push(token(TokenKind.Percent, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === ">") {
			tokens.push(token(TokenKind.Bang, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "." && i + 1 < source.length && source[i + 1] === ".") {
			tokens.push(token(TokenKind.DotDot, null, line, column));
			i += 2;
			column += 2;
			continue;
		}

		if (ch === ".") {
			tokens.push(token(TokenKind.Dot, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "'") {
			const startLine = line;
			const startColumn = column;
			i += 1;
			column += 1;
			let value = "";
			while (i < source.length && source[i] !== "'") {
				if (source[i] === "\\") {
					const escaped = source[i + 1];
					const decoded =
						escaped === "n"
							? "\n"
							: escaped === "t"
								? "\t"
								: escaped === "\\"
									? "\\"
									: escaped === "'"
										? "'"
										: escaped;
					if (escaped === "\n") {
						line += 1;
						column = 1;
					} else {
						column += 2;
					}
					value += decoded;
					i += 2;
					continue;
				}
				if (source[i] === "\n") {
					line += 1;
					column = 1;
				} else {
					column += 1;
				}
				value += source[i];
				i += 1;
			}
			if (i >= source.length) {
				throw new SyntaxError(
					`Unterminated string literal at ${startLine}:${startColumn}`,
				);
			}
			tokens.push(token(TokenKind.String, value, startLine, startColumn));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "]" && i + 1 < source.length && source[i + 1] === "[") {
			if (bracketDepth > 0) {
				tokens.push(token(TokenKind.RBracket, null, line, column));
				bracketDepth -= 1;
				tokens.push(token(TokenKind.LBracket, null, line, column + 1));
				bracketDepth += 1;
				i += 2;
				column += 2;
			} else {
				tokens.push(token(TokenKind.TildeLess, null, line, column));
				i += 2;
				column += 2;
			}
			continue;
		}

		if (ch === "[" && i + 1 < source.length && source[i + 1] === "]") {
			tokens.push(token(TokenKind.GreaterTilde, null, line, column));
			i += 2;
			column += 2;
			continue;
		}

		if (ch === "[") {
			tokens.push(token(TokenKind.LBracket, null, line, column));
			bracketDepth += 1;
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "]") {
			tokens.push(token(TokenKind.RBracket, null, line, column));
			bracketDepth -= 1;
			i += 1;
			column += 1;
			continue;
		}

		if (ch === ",") {
			tokens.push(token(TokenKind.Comma, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === ":") {
			tokens.push(token(TokenKind.Colon, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		if (ch === "{") {
			tokens.push(token(TokenKind.End, null, line, column));
			i += 1;
			column += 1;
			continue;
		}

		throw new SyntaxError(
			`Unexpected character ${JSON.stringify(ch)} at ${line}:${column}`,
		);
	}

	tokens.push(token(TokenKind.Eof, null, line, column));
	return tokens;
}

function isDigit(ch: string) {
	return ch >= "0" && ch <= "9";
}

function isIdentifierStart(ch: string) {
	return (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_";
}

function isIdentifierPart(ch: string) {
	return isIdentifierStart(ch) || isDigit(ch);
}
