export const TokenKind = {
	Integer: "INTEGER",
	Identifier: "IDENTIFIER",
	Import: "IMPORT",
	Export: "EXPORT",
	Summon: "SUMMON",
	Graph: "GRAPH",
	If: "IF",
	Doubt: "DOUBT",
	Else: "ELSE",
	Loop: "LOOP",
	Switch: "SWITCH",
	Break: "BREAK",
	Walk: "WALK",
	End: "END",
	Give: "GIVE",
	Plus: "PLUS",
	Minus: "MINUS",
	Star: "STAR",
	Slash: "SLASH",
	Percent: "PERCENT",
	AmpersandAmpersand: "AMPERSAND_AMPERSAND",
	PipePipe: "PIPE_PIPE",
	Bang: "BANG",
	TildeEquals: "TILDE_EQUALS",
	EqualsTilde: "EQUALS_TILDE",
	TildeLess: "TILDE_LESS",
	GreaterTilde: "GREATER_TILDE",
	TildeMinus: "TILDE_MINUS",
	Equals: "EQUALS",
	ColonEquals: "COLON_EQUALS",
	ColonEqualsQuestion: "COLON_EQUALS_QUESTION",
	EqualsQuestion: "EQUALS_QUESTION",
	LParen: "LPAREN",
	RParen: "RPAREN",
	LBracket: "LBRACKET",
	RBracket: "RBRACKET",
	Comma: "COMMA",
	Colon: "COLON",
	String: "STRING",
	Dot: "DOT",
	DotDot: "DOT_DOT",
	Newline: "NEWLINE",
	Eof: "EOF",
} as const;

export type TokenKind = (typeof TokenKind)[keyof typeof TokenKind];

export type TokenValue = number | string | null;

export interface Token {
	kind: TokenKind;
	value: TokenValue;
	line: number;
	column: number;
}

export const KEYWORDS: Record<string, TokenKind> = {
	import: TokenKind.Import,
	export: TokenKind.Export,
	summon: TokenKind.Summon,
	if: TokenKind.If,
	doubt: TokenKind.Doubt,
	else: TokenKind.Else,
	loop: TokenKind.Loop,
	switch: TokenKind.Switch,
	break: TokenKind.Break,
	walk: TokenKind.Walk,
	end: TokenKind.End,
	graph: TokenKind.Graph,
	give: TokenKind.Give,
};

export function token(
	kind: TokenKind,
	value: TokenValue = null,
	line = 0,
	column = 0,
): Token {
	return {
		kind,
		value,
		line,
		column,
	};
}
