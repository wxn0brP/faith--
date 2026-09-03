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
	if (typeof value === "object" && value !== null) {
		let hash = 0;
		for (const key of Object.keys(value).sort()) {
			hash +=
				stableHash(key) +
				stableHash((value as Record<string, FaithValue>)[key]);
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
		return (
			left.length === right.length &&
			left.every((value, index) => deepEqual(value, right[index]))
		);
	}
	if (isFaithObject(left) && isFaithObject(right)) {
		const leftKeys = Object.keys(left);
		const rightKeys = Object.keys(right);
		return (
			leftKeys.length === rightKeys.length &&
			leftKeys.every(key => deepEqual(left[key], right[key]))
		);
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
	if (isFaithObject(value)) {
		return Object.values(value).some(isOpaqueFaithValue);
	}
	return typeof value === "function";
}

export function formatFaithValue(value: FaithValue): string {
	if (Array.isArray(value)) {
		return `[${value.map(formatFaithValue).join(", ")}]`;
	}
	if (isFaithObject(value)) {
		return `[${Object.entries(value)
			.map(([key, item]) => `${JSON.stringify(key)}: ${formatFaithValue(item)}`)
			.join(", ")}]`;
	}
	return String(value);
}

function isFaithObject(value: FaithValue): value is Record<string, FaithValue> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
