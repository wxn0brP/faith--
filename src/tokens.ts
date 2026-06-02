export const TokenKind = {
	Integer: "INTEGER",
	Identifier: "IDENTIFIER",
	Print: "PRINT",
	Read: "READ",
	Import: "IMPORT",
	Export: "EXPORT",
	Summon: "SUMMON",
	Graph: "GRAPH",
	If: "IF",
	Else: "ELSE",
	Loop: "LOOP",
	Switch: "SWITCH",
	Break: "BREAK",
	End: "END",
	Exit: "EXIT",
	Plus: "PLUS",
	Minus: "MINUS",
	Star: "STAR",
	Slash: "SLASH",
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
}

export const KEYWORDS: Record<string, TokenKind> = {
	print: TokenKind.Print,
	read: TokenKind.Read,
	import: TokenKind.Import,
	export: TokenKind.Export,
	summon: TokenKind.Summon,
	if: TokenKind.If,
	else: TokenKind.Else,
	loop: TokenKind.Loop,
	switch: TokenKind.Switch,
	break: TokenKind.Break,
	end: TokenKind.End,
	exit: TokenKind.Exit,
	graph: TokenKind.Graph,
};

export function token(kind: TokenKind, value: TokenValue = null): Token {
	return { kind, value };
}
