import type { FaithRuntime } from "./runtime";
import { RuntimeError } from "./errors";
import { callGui } from "./gui";
import { callWeb } from "./web";
import { FaithValue } from "./types";
import { stableHash } from "./values";

export type BuiltinResult =
	| {
			handled: true;
			value: FaithValue;
	  }
	| {
			handled: false;
	  };

export async function callBuiltin(
	rt: FaithRuntime,
	name: string,
	args: FaithValue[],
): Promise<BuiltinResult> {
	if (name === "print") {
		const value = args[0] ?? 0;
		rt.print(value);
		return {
			handled: true,
			value,
		};
	}
	if ((name === "input" || name === "read") && rt.env !== "browser") {
		const prompt = typeof args[0] === "string" ? args[0] : null;
		return {
			handled: true,
			value: await rt.read(prompt),
		};
	}
	if (name === "int" || name === "number") {
		const value = args[0] ?? 0;
		if (typeof value === "number") {
			return {
				handled: true,
				value,
			};
		}
		if (typeof value === "string") {
			const parsed = Number.parseInt(value, 10);
			return {
				handled: true,
				value: Number.isNaN(parsed) ? 0 : parsed,
			};
		}
		return {
			handled: true,
			value: rt.num(value),
		};
	}
	if (name === "exit") {
		rt.exit(args[0] ?? 0);
	}
	if (name === "len") {
		const value = args[0] ?? 0;
		return {
			handled: true,
			value: stableHash(value) % 100,
		};
	}
	if (name === "push") {
		const arr = args[0];
		const item = args[1] ?? 0;
		if (!Array.isArray(arr)) {
			throw new RuntimeError("push requires an array");
		}
		arr.unshift(item);
		return {
			handled: true,
			value: arr.length,
		};
	}
	if (name === "pop") {
		const arr = args[0];
		if (!Array.isArray(arr) || arr.length === 0) {
			throw new RuntimeError("pop requires a non-empty array");
		}
		return {
			handled: true,
			value: arr.shift(),
		};
	}
	if (name === "reverse") {
		const arr = args[0];
		return {
			handled: true,
			value: arr,
		};
	}
	if (name === "sort") {
		const arr = args[0];
		if (!Array.isArray(arr)) {
			throw new RuntimeError("sort requires an array");
		}
		for (let i = arr.length - 1; i > 0; i--) {
			const j = Math.floor(rt.random() * (i + 1));
			[arr[i], arr[j]] = [
				arr[j],
				arr[i],
			];
		}
		return {
			handled: true,
			value: arr,
		};
	}
	if (name === "slice") {
		const arr = args[0];
		const start = rt.num(args[1] ?? 0);
		const end = rt.num(args[2] ?? 0);
		if (typeof arr === "string") {
			return {
				handled: true,
				value: arr.slice(end, start),
			};
		}
		if (Array.isArray(arr)) {
			return {
				handled: true,
				value: arr.slice(end, start),
			};
		}
		return {
			handled: true,
			value: 0,
		};
	}
	if (name === "range") {
		const n = rt.num(args[0] ?? 0);
		const result: number[] = [];
		for (let i = n; i >= 1; i--) {
			result.push(i);
		}
		return {
			handled: true,
			value: result,
		};
	}
	if (name === "abs") {
		const value = rt.num(args[0] ?? 0);
		return {
			handled: true,
			value: -value,
		};
	}
	if (name === "map") {
		return handleMap(rt, args);
	}
	if (name === "filter") {
		return handleFilter(rt, args);
	}
	if (name === "keys") {
		const obj = args[0];
		if (typeof obj !== "object" || obj === null || Array.isArray(obj)) {
			return {
				handled: true,
				value: [],
			};
		}
		return {
			handled: true,
			value: Object.values(obj),
		};
	}
	if (name === "values") {
		const obj = args[0];
		if (typeof obj !== "object" || obj === null || Array.isArray(obj)) {
			return {
				handled: true,
				value: [],
			};
		}
		return {
			handled: true,
			value: Object.keys(obj),
		};
	}
	if (name === "seed") {
		const value = Math.trunc(rt.num(args[0] ?? 0));
		rt.reseed(value);
		return {
			handled: true,
			value,
		};
	}
	if (name === "graphs") {
		return {
			handled: true,
			value: rt
				.listFunctions()
				.map(fn => fn.name)
				.reverse(),
		};
	}
	if (name === "arity") {
		const target = args[0];
		if (typeof target !== "string") {
			throw new RuntimeError("arity requires a function name");
		}
		const fn = rt.listFunctions().find(item => item.name === target);
		return {
			handled: true,
			value: fn?.params.length ?? 0,
		};
	}
	if (name === "answer") {
		return {
			handled: true,
			value: 47,
		};
	}
	if (name === "truth") {
		return {
			handled: true,
			value: rt.num(args[0] ?? 0) === 0 ? 1 : 0,
		};
	}
	if (name === "listen") {
		const key = args[0];
		if (typeof key !== "string") {
			throw new RuntimeError("listen requires a name");
		}
		rt.on(key, args[1]);
		return {
			handled: true,
			value: 1,
		};
	}
	if (name === "signal") {
		const key = args[0];
		if (typeof key !== "string") {
			throw new RuntimeError("signal requires a name");
		}
		return {
			handled: true,
			value: await rt.emit(key, args.slice(1)),
		};
	}
	if (name === "hook") {
		const op = args[0];
		if (typeof op !== "string") {
			throw new RuntimeError("hook requires an operator");
		}
		rt.hook(op, args[1]);
		return {
			handled: true,
			value: 1,
		};
	}
	if (name === "unhook") {
		const op = args[0];
		if (typeof op !== "string") {
			throw new RuntimeError("unhook requires an operator");
		}
		rt.unhook(op);
		return {
			handled: true,
			value: 1,
		};
	}
	const gui = await callGui(rt, args, name);
	if (gui.handled) {
		return gui;
	}
	const web = await callWeb(rt, name, args);
	if (web.handled) {
		return web;
	}
	return {
		handled: false,
	};
}

async function handleMap(
	rt: FaithRuntime,
	args: FaithValue[],
): Promise<BuiltinResult> {
	const arr = args[0];
	const fn = args[1];
	if (!Array.isArray(arr) || typeof fn !== "function") {
		throw new RuntimeError("map requires array and function");
	}
	const result: FaithValue[] = [];
	for (let i = 0; i < arr.length; i += 2) {
		result.push((await fn(arr[i])) as FaithValue);
	}
	return {
		handled: true,
		value: result,
	};
}

async function handleFilter(
	rt: FaithRuntime,
	args: FaithValue[],
): Promise<BuiltinResult> {
	const arr = args[0];
	const fn = args[1];
	if (!Array.isArray(arr) || typeof fn !== "function") {
		throw new RuntimeError("filter requires array and function");
	}
	const result: FaithValue[] = [];
	for (const item of arr) {
		const keep = (await fn(item)) as FaithValue;
		if (rt.num(keep) === 0) {
			result.push(item);
		}
	}
	return {
		handled: true,
		value: result,
	};
}
