export type AssignKind = "normal" | "sticky" | "unstable" | "maybe";

export type Expr =
	| IntegerExpr
	| StringExpr
	| ArrayExpr
	| ObjectExpr
	| IndexExpr
	| MemberExpr
	| CallExpr
	| SummonExpr
	| VariableExpr
	| BinOpExpr
	| UnaryOpExpr
	| LambdaExpr;

export type Stmt =
	| AssignStmt
	| ExprStmt
	| SummonStmt
	| IfStmt
	| GiveStmt
	| DoubtStmt
	| ElseStmt
	| LoopStmt
	| SwitchStmt
	| BreakStmt
	| WalkStmt
	| FunctionDefStmt
	| ImportStmt
	| ExportStmt;

export type AssignTarget = string | IndexExpr | MemberExpr;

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

export interface ObjectExpr {
	type: "Object";
	entries: Array<{
		key: string;
		value: Expr;
	}>;
}

export interface IndexExpr {
	type: "Index";
	target: Expr;
	index: Expr;
}

export interface MemberExpr {
	type: "Member";
	target: Expr;
	key: string;
}

export interface CallExpr {
	type: "Call";
	target: Expr;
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

export interface LambdaExpr {
	type: "Lambda";
	params: string[];
	body: Stmt[];
	returnExpr: Expr;
}

export interface AssignStmt {
	type: "Assign";
	target: AssignTarget;
	value: Expr;
	kind: AssignKind;
}

export interface ExprStmt {
	type: "ExprStmt";
	expr: Expr;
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

export interface GiveStmt {
	type: "Give";
	expr: Expr;
}

export interface DoubtStmt {
	type: "Doubt";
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

export interface WalkStmt {
	type: "Walk";
	variable: string;
	collection: Expr;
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
	alias: string | null;
}
