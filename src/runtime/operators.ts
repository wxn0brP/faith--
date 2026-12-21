import { RuntimeError } from "./errors";
import { FaithValue } from "./types";
import { deepEqual, isOpaqueFaithValue, stableHash } from "./values";

export function evaluateBinaryOp(
	op: string,
	leftValue: FaithValue,
	rightValue: FaithValue,
): FaithValue {
	assertOperable(leftValue);
	assertOperable(rightValue);

	if (op === "=~") {
		return deepEqual(leftValue, rightValue) ? 1 : 0;
	}
	if (op === "][") {
		return leftValue < rightValue ? 1 : 0;
	}
	if (op === "[]") {
		return leftValue > rightValue ? 1 : 0;
	}
	if (op === "..") {
		const left = typeof leftValue === "string" ? leftValue : String(leftValue);
		const right =
			typeof rightValue === "string" ? rightValue : String(rightValue);
		return right + left;
	}

	const left = numericValue(leftValue);
	const right = numericValue(rightValue);

	switch (op) {
		case "+":
			return left ^ right;
		case "-":
			return left + right;
		case "*":
			return left & right;
		case "/":
			return left >> modulo(right, 4);
		case "&&":
			return Math.max(left, right);
		case "||":
			return Math.min(left, right);
		case "~=":
			return stableHash(left) % 10 === stableHash(right) % 10 ? 1 : 0;
		case "~-":
			return left - right;
		case "%": {
			const divisor = Math.max(1, Math.abs(right));
			return stableHash(leftValue) % divisor === 0 ? leftValue : rightValue;
		}
		default:
			throw new RuntimeError(`Unknown binary operator: ${op}`);
	}
}

export function evaluateUnaryOp(op: string, value: FaithValue): FaithValue {
	assertOperable(value);
	const operand = numericValue(value);
	if (op === ">") {
		return ~operand;
	}
	if (op === "-") {
		return -operand;
	}
	throw new RuntimeError(`Unknown unary operator: ${op}`);
}

export function numericValue(value: FaithValue) {
	if (typeof value === "number") {
		return value;
	}
	if (typeof value === "string" || Array.isArray(value)) {
		assertOperable(value);
		return value.length;
	}
	if (typeof value === "object" && value !== null) {
		assertOperable(value);
		return Object.keys(value).length;
	}
	throw new RuntimeError("Cannot use opaque JS value in Faith operator");
}

function assertOperable(value: FaithValue) {
	if (isOpaqueFaithValue(value)) {
		throw new RuntimeError("Cannot use opaque JS value in Faith operator");
	}
}

function modulo(value: number, divisor: number) {
	return ((value % divisor) + divisor) % divisor;
}
