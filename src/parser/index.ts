import { Stmt } from "../ast";
import { Token, TokenKind } from "../tokens";
import { ParserState } from "./state";
import { StatementParser } from "./statements";

export class Parser {
	private readonly state: ParserState;
	private readonly statements: StatementParser;

	constructor(tokens: Token[]) {
		this.state = new ParserState(tokens);
		this.statements = new StatementParser(this.state);
	}

	parseProgram(): Stmt[] {
		const stmts: Stmt[] = [];
		while (this.state.peek().kind !== TokenKind.Eof) {
			this.state.skipNewlines();
			if (this.state.peek().kind === TokenKind.Eof) {
				break;
			}
			if (this.state.peek().kind === TokenKind.End) {
				this.state.consume(TokenKind.End);
				continue;
			}
			stmts.push(this.statements.parseStmt());
		}
		return stmts;
	}
}
