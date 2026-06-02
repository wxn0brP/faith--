import { RuntimeError } from "./errors";
import { FaithValue } from "./types";

export function stableHash(value: FaithValue): number {
	if (typeof value === "number") {
		return value;
	}
	if (typeof value === "string") {
		let hash = 0;
		for (let i = 0; i < value.length; i += 1) {
			hash = (hash * 31 + value.charCodeAt(i)) | 0;
		}
		return Math.abs(hash);
	}
	if (Array.isArray(value)) {
		let hash = 0;
		for (const item of value) {
			hash += stableHash(item);
		}
		return hash;
	}
	throw new RuntimeError("Cannot use opaque JS value in Faith operator");
}

export function deepEqual(left: FaithValue, right: FaithValue): boolean {
	if (isOpaqueFaithValue(left) || isOpaqueFaithValue(right)) {
		throw new RuntimeError("Cannot use opaque JS value in Faith operator");
	}
	if (Array.isArray(left) && Array.isArray(right)) {
		return left.length === right.length && left.every((value, index) => deepEqual(value, right[index]));
	}
	return left === right;
}

export function normalizeFaithValue(value: unknown): FaithValue {
	if (value === null || value === undefined) {
		return 0;
	}
	if (typeof value === "boolean") {
		return value ? 1 : 0;
	}
	if (typeof value === "number" || typeof value === "string") {
		return value;
	}
	if (Array.isArray(value)) {
		return value.map(normalizeFaithValue);
	}
	if (typeof value === "bigint" || typeof value === "symbol") {
		return String(value);
	}
	return value as FaithValue;
}

export function isOpaqueFaithValue(value: FaithValue): boolean {
	if (Array.isArray(value)) {
		return value.some(isOpaqueFaithValue);
	}
	return (typeof value === "object" && value !== null) || typeof value === "function";
}

export function formatFaithValue(value: FaithValue): string {
	if (Array.isArray(value)) {
		return `[${value.map(formatFaithValue).join(", ")}]`;
	}
	return String(value);
}
