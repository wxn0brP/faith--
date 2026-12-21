import type { BuiltinResult } from "./builtins";
import { RuntimeError } from "./errors";
import { requireDocument } from "./gui";
import type { FaithRuntime } from "./runtime";
import { FaithValue } from "./types";

export async function callWeb(
	rt: FaithRuntime,
	name: string,
	args: FaithValue[],
): Promise<BuiltinResult> {
	switch (name) {
		case "request":
			return ok(await handleRequest(args));
		case "send":
			return ok(
				await handleRequest([
					args[0],
					"POST",
					args[1],
					args[2],
				]),
			);
		case "upload":
			return ok(await handleUpload(args));
		case "stream":
			return ok(handleStream(rt, args));
		case "stop":
			return ok(handleStop(args));
		case "store":
			return ok(handleStore(args));
		case "crumb":
			return ok(handleCrumb(args));
		case "go":
			return ok(handleGo(args));
		case "title":
			return ok(handleTitle(args));
		case "pull":
			return ok(handlePull(args));
		default:
			return {
				handled: false,
			};
	}
}

function ok(value: FaithValue): BuiltinResult {
	return {
		handled: true,
		value,
	};
}

async function handleRequest(args: FaithValue[]): Promise<FaithValue> {
	let url = toText(args[0]);
	const method = (toText(args[1]) || "GET").toUpperCase();
	const body = args[2];
	const headers = toRecord(args[3]);

	const init: RequestInit = {
		method,
		credentials: "same-origin",
	};

	if (body !== undefined && body !== 0) {
		if (method === "GET") {
			const query = new URLSearchParams(toRecord(body)).toString();
			if (query.length > 0) {
				url += url.includes("?") ? `&${query}` : `?${query}`;
			}
		} else if (typeof body === "string") {
			init.body = body;
			headers["Content-Type"] ??= "text/plain";
		} else {
			init.body = JSON.stringify(body);
			headers["Content-Type"] ??= "application/json";
		}
	}

	if (Object.keys(headers).length > 0) {
		init.headers = headers;
	}

	const response = await fetch(url, init);
	return makeResponse(response);
}

async function handleUpload(args: FaithValue[]): Promise<FaithValue> {
	if (typeof FormData === "undefined") {
		throw new RuntimeError("upload requires a browser environment");
	}

	const url = toText(args[0]);
	const fields = toRecord(args[1]);
	const picker = args[2] as unknown as HTMLInputElement | null;
	const fieldName = toText(args[3]) || "filefield";

	const form = new FormData();
	for (const [key, value] of Object.entries(fields)) {
		form.append(key, value);
	}

	const picked = picker?.files ? Array.from(picker.files) : [];
	for (const file of picked) {
		form.append(fieldName, file, file.name);
	}

	const response = await fetch(url, {
		method: "POST",
		body: form,
		credentials: "same-origin",
	});
	return makeResponse(response);
}

function handleStream(rt: FaithRuntime, args: FaithValue[]): FaithValue {
	if (typeof EventSource === "undefined") {
		throw new RuntimeError("stream requires a browser environment");
	}

	const url = toText(args[0]);
	const handler = args[1];
	const source = new EventSource(url, {
		withCredentials: true,
	});

	source.onmessage = event => {
		if (typeof handler === "function") {
			void rt.callValue(handler, [
				event.data,
			]);
		}
	};

	return source as unknown as FaithValue;
}

function handleStop(args: FaithValue[]): FaithValue {
	const source = args[0] as unknown as EventSource | null;
	if (source && typeof source.close === "function") {
		source.close();
		return 1;
	}
	return 0;
}

function handleStore(args: FaithValue[]): FaithValue {
	if (typeof localStorage === "undefined") {
		throw new RuntimeError("store requires a browser environment");
	}

	const key = toText(args[0]);
	if (args[1] === undefined) {
		return localStorage.getItem(key) ?? "";
	}

	localStorage.setItem(key, toText(args[1]));
	return 1;
}

function handleCrumb(args: FaithValue[]): FaithValue {
	const doc = requireDocument();
	const name = toText(args[0]);

	if (args[1] === undefined) {
		return readCookie(doc, name);
	}

	const value = toText(args[1]);
	if (value === "") {
		doc.cookie = `${name}=; path=/; SameSite=Lax; max-age=0`;
		return "";
	}

	doc.cookie = `${name}=${encodeURIComponent(value)}; path=/; SameSite=Lax`;
	return value;
}

function handleGo(args: FaithValue[]): FaithValue {
	const url = toText(args[0]);
	if (typeof location !== "undefined") {
		location.href = url;
	}
	return url;
}

function handleTitle(args: FaithValue[]): FaithValue {
	const doc = requireDocument();
	const previous = doc.title;
	doc.title = toText(args[0]);
	return previous;
}

function handlePull(args: FaithValue[]): FaithValue {
	const doc = requireDocument();
	const url = toText(args[0]);
	const filename = toText(args[1]);

	const anchor = doc.createElement("a");
	anchor.href = url;
	if (filename) {
		anchor.download = filename;
	}
	anchor.style.display = "none";
	doc.body.appendChild(anchor);
	anchor.click();
	anchor.remove();
	return 1;
}

function makeResponse(response: Response): FaithValue {
	return {
		status: response.status,
		ok: response.ok ? 1 : 0,
		text: () => response.text(),
		json: () => response.json().catch(() => 0),
	} as unknown as FaithValue;
}

function readCookie(doc: Document, name: string): string {
	const prefix = `${name}=`;
	for (const part of doc.cookie.split(";")) {
		const trimmed = part.trim();
		if (trimmed.startsWith(prefix)) {
			return decodeURIComponent(trimmed.slice(prefix.length));
		}
	}
	return "";
}

function toText(value: FaithValue | undefined): string {
	if (typeof value === "string") {
		return value;
	}
	if (typeof value === "number") {
		return String(value);
	}
	return "";
}

function toRecord(value: FaithValue | undefined): Record<string, string> {
	if (value === null || value === undefined || typeof value !== "object") {
		return {};
	}
	if (Array.isArray(value)) {
		return {};
	}

	const record: Record<string, string> = {};
	for (const [key, item] of Object.entries(
		value as Record<string, FaithValue>,
	)) {
		record[key] = toText(item);
	}
	return record;
}
