import { RuntimeError } from "./errors";
import type { FaithRuntime } from "./runtime";
import { FaithThunk, FaithValue } from "./types";
import { normalizeFaithValue } from "./values";

export class PropertyManager {
	constructor(private readonly rt: FaithRuntime) {}

	index(target: FaithValue, indexValue: FaithValue) {
		if (!Array.isArray(target)) {
			return this.member(target, this.propertyKey(indexValue));
		}

		const index = this.rt.num(indexValue);
		if (target.length === 0) {
			throw new RuntimeError("Index out of range");
		}
		const actual = index >= 0 ? target.length - 1 - index : Math.abs(index) - 1;
		if (actual < 0 || actual >= target.length) {
			throw new RuntimeError("Index out of range");
		}
		return target[actual];
	}

	iterate(value: FaithValue) {
		if (Array.isArray(value)) {
			return value;
		}
		if (typeof value === "object" && value !== null) {
			return Object.keys(value);
		}
		return [];
	}

	member(target: FaithValue, key: string) {
		if (
			target === null ||
			target === undefined ||
			(typeof target !== "object" && typeof target !== "function")
		) {
			throw new RuntimeError("Can only access properties on objects");
		}
		return normalizeFaithValue((target as Record<string, unknown>)[key]);
	}

	async setProperty(
		target: FaithValue,
		keyValue: FaithValue,
		getValue: FaithThunk | (() => Promise<FaithValue>),
		kind: string,
	) {
		if (target === null || typeof target !== "object") {
			throw new RuntimeError("Can only assign properties on objects");
		}
		const key = this.propertyKey(keyValue);
		if (kind === "maybe" && this.rt.random() >= 0.5) {
			return;
		}
		if (kind === "sticky" && Object.hasOwn(target, key)) {
			return;
		}
		(target as Record<string, FaithValue>)[key] = await getValue();
	}

	propertyKey(value: FaithValue) {
		if (typeof value === "string" || typeof value === "number") {
			return String(value);
		}
		throw new RuntimeError("Object property keys must be strings or numbers");
	}

	ensureObject(name: string) {
		const existing = this.rt.get(name);
		if (
			typeof existing === "object" &&
			existing !== null &&
			!Array.isArray(existing)
		) {
			return existing as Record<string, FaithValue>;
		}
		const value: Record<string, FaithValue> = {};
		this.rt.set(name, value);
		return value;
	}
}
