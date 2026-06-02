export type AssignKind = "normal" | "sticky" | "unstable" | "maybe";

export type Expr =
	| IntegerExpr
	| StringExpr
	| ArrayExpr
	| IndexExpr
	| CallExpr
	| SummonExpr
	| VariableExpr
	| BinOpExpr
	| UnaryOpExpr
	| ReadExpr;

export type Stmt =
	| AssignStmt
	| PrintStmt
	| ReadStmt
	| SummonStmt
	| IfStmt
	| ElseStmt
	| LoopStmt
	| SwitchStmt
	| BreakStmt
	| FunctionDefStmt
	| ImportStmt
	| ExportStmt
	| ExitStmt;

export interface IntegerExpr {
	type: "Integer";
	value: number;
}

export interface StringExpr {
	type: "String";
	value: string;
}

export interface ArrayExpr {
	type: "Array";
	elements: Expr[];
}

export interface IndexExpr {
	type: "Index";
	target: Expr;
	index: Expr;
}

export interface CallExpr {
	type: "Call";
	name: string;
	args: Expr[];
}

export interface SummonExpr {
	type: "Summon";
	code: string;
	args: Expr[];
}

export interface VariableExpr {
	type: "Variable";
	name: string;
}

export interface BinOpExpr {
	type: "BinOp";
	op: string;
	left: Expr;
	right: Expr;
}

export interface UnaryOpExpr {
	type: "UnaryOp";
	op: string;
	operand: Expr;
}

export interface ReadExpr {
	type: "Read";
	prompt: string | null;
}

export interface AssignStmt {
	type: "Assign";
	target: string;
	value: Expr;
	kind: AssignKind;
}

export interface PrintStmt {
	type: "Print";
	expr: Expr;
}

export interface ReadStmt {
	type: "ReadStmt";
	prompt: string | null;
}

export interface SummonStmt {
	type: "SummonStmt";
	code: string;
	args: Expr[];
}

export interface IfStmt {
	type: "If";
	expr: Expr;
	body: Stmt[];
}

export interface ElseStmt {
	type: "Else";
	expr: Expr;
	body: Stmt[];
}

export interface LoopStmt {
	type: "Loop";
	expr: Expr;
	body: Stmt[];
}

export interface SwitchStmt {
	type: "Switch";
	expr: Expr;
	body: Stmt[];
}

export interface BreakStmt {
	type: "Break";
	expr: Expr;
	body: Stmt[];
}

export interface FunctionDefStmt {
	type: "FunctionDef";
	name: string;
	params: string[];
	body: Stmt[];
	returnExpr: Expr;
}

export interface ImportStmt {
	type: "Import";
	name: string;
	args: number[];
}

export interface ExportStmt {
	type: "Export";
	name: string;
	args: number[];
}

export interface ExitStmt {
	type: "Exit";
	expr: Expr;
}
