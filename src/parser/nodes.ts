import { BinOpExpr, Expr, UnaryOpExpr } from "../ast";

export function binOp(op: string, left: Expr, right: Expr): BinOpExpr {
	return {
		type: "BinOp",
		op,
		left,
		right,
	};
}

export function unaryOp(op: string, operand: Expr): UnaryOpExpr {
	return {
		type: "UnaryOp",
		op,
		operand,
	};
}
