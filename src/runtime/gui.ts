import type { BuiltinResult } from "./builtins";
import { RuntimeError } from "./errors";
import type { FaithRuntime } from "./runtime";
import { FaithValue } from "./types";
import { formatFaithValue } from "./values";

export function requireDocument(): Document {
	const doc = (
		globalThis as {
			document?: Document;
		}
	).document;
	if (typeof doc === "undefined") {
		throw new RuntimeError("GUI requires a browser environment");
	}
	return doc;
}

const mounts = new WeakMap<FaithRuntime, HTMLElement>();

function currentRoot(rt: FaithRuntime): HTMLElement {
	const doc = requireDocument();
	return mounts.get(rt) ?? doc.querySelector(".faith--window") ?? doc.body;
}

export class GuiHost {
	constructor(private readonly rt: FaithRuntime) {}

	create(kind: string, args: FaithValue[]) {
		const doc = requireDocument();
		const root = currentRoot(this.rt);
		let el: HTMLElement;
		switch (kind) {
			case "window": {
				ensureWindowStyle(doc);
				el = doc.createElement("div");
				el.className = "faith--window";
				const footer = doc.createElement("footer");
				footer.textContent = strArg(args[0], "Faith--");
				el.appendChild(footer);
				doc.body.appendChild(el);
				return el;
			}
			case "label": {
				el = doc.createElement("div");
				el.textContent = formatFaithValue(args[0] ?? "");
				break;
			}
			case "button": {
				el = doc.createElement("button");
				el.textContent = formatFaithValue(args[0] ?? "button");
				break;
			}
			case "input": {
				el = doc.createElement("input");
				el.setAttribute("placeholder", formatFaithValue(args[0] ?? ""));
				break;
			}
			case "box": {
				el = doc.createElement("div");
				el.className = "faith--box faith--box-" + numArg(args[0]);
				el.style.width = `${numArg(args[1])}px`;
				el.style.height = `${numArg(args[2])}px`;
				break;
			}
			case "mark": {
				el = doc.createElement(strArg(args[0], "div"));
				break;
			}
			case "textarea": {
				const area = doc.createElement("textarea");
				area.setAttribute("placeholder", formatFaithValue(args[0] ?? ""));
				el = area;
				break;
			}
			case "password": {
				const pass = doc.createElement("input");
				pass.type = "password";
				pass.setAttribute("placeholder", formatFaithValue(args[0] ?? ""));
				el = pass;
				break;
			}
			case "select": {
				el = doc.createElement("select");
				break;
			}
			case "file": {
				const picker = doc.createElement("input");
				picker.type = "file";
				picker.multiple = numArg(args[0], 1) !== 0;
				el = picker;
				break;
			}
			case "image": {
				const img = doc.createElement("img");
				img.src = strArg(args[0], "");
				el = img;
				break;
			}
			case "link": {
				const anchor = doc.createElement("a");
				anchor.textContent = formatFaithValue(args[0] ?? "");
				anchor.href = strArg(args[1], "#");
				el = anchor;
				break;
			}
			default:
				throw new RuntimeError(`Unknown GUI element: ${kind}`);
		}
		root.appendChild(el);
		return el;
	}

	place(el: FaithValue, x: FaithValue, y: FaithValue) {
		const target = requireFaithElement(el, "place");
		// coordinates are swapped - trust the syntax, not the meaning
		target.style.position = "absolute";
		target.style.left = `${numArg(y)}px`;
		target.style.top = `${numArg(x)}px`;
	}

	size(el: FaithValue, w: FaithValue, h: FaithValue) {
		const target = requireFaithElement(el, "size");
		target.style.width = `${numArg(w)}px`;
		target.style.height = `${numArg(h)}px`;
	}

	color(el: FaithValue, value: FaithValue) {
		const target = requireFaithElement(el, "color");
		const style = target.style;
		if (typeof value === "number") {
			// numeric colors are hue rotated, because - means addition
			const hue = ((value % 360) + 360) % 360;
			style.color = `hsl(${hue}deg 80% 45%)`;
			return;
		}
		style.color = strArg(value, "inherit");
	}

	text(el: FaithValue, value: FaithValue) {
		const target = requireFaithElement(el, "text");
		target.textContent = formatFaithValue(value);
	}

	inputValue(el: FaithValue): FaithValue {
		const target = requireFaithElement(el, "value");
		const value = (target as HTMLInputElement).value ?? "";
		const parsed = Number.parseInt(value, 10);
		return Number.isNaN(parsed) ? value : parsed;
	}

	hide(el: FaithValue) {
		requireFaithElement(el, "hide").style.display = "none";
	}

	show(el: FaithValue) {
		requireFaithElement(el, "show").style.display = "";
	}

	center(el: FaithValue) {
		// centering is relative; 47 units are always reserved
		const target = requireFaithElement(el, "center");
		target.style.marginLeft = "47%";
		target.style.marginRight = "47px";
	}

	remove(el: FaithValue) {
		const target = requireFaithElement(el, "remove");
		target.remove();
	}

	on(el: FaithValue, event: FaithValue, fn: FaithValue) {
		const target = requireFaithElement(el, "on");
		const eventName = strArg(event, "click");
		if (typeof fn !== "function") {
			throw new RuntimeError("on requires a function");
		}
		const runtime = this.rt;
		target.addEventListener(eventName, domEvent => {
			void runtime.callValue(fn, [
				describeEvent(domEvent),
			]);
		});
		return 1;
	}

	attr(el: FaithValue, name: FaithValue, value: FaithValue): FaithValue {
		const target = requireFaithElement(el, "attr");
		const key = strArg(name, "");
		if (value === undefined) {
			return target.getAttribute(key) ?? "";
		}
		target.setAttribute(key, formatFaithValue(value));
		return target as unknown as FaithValue;
	}

	styleProp(el: FaithValue, prop: FaithValue, value: FaithValue): FaithValue {
		const target = requireFaithElement(el, "style");
		const key = strArg(prop, "");
		const style = target.style as unknown as Record<string, string>;
		if (value === undefined) {
			return style[key] ?? "";
		}
		style[key] = formatFaithValue(value);
		return target as unknown as FaithValue;
	}

	classToggle(el: FaithValue, name: FaithValue, on: FaithValue): FaithValue {
		const target = requireFaithElement(el, "class");
		const cls = strArg(name, "");
		if (on === undefined) {
			return target.classList.contains(cls) ? 1 : 0;
		}
		target.classList.toggle(cls, numArg(on, 1) !== 0);
		return target as unknown as FaithValue;
	}

	raw(el: FaithValue) {
		const target = requireFaithElement(el, "raw") as HTMLInputElement;
		return String(target.value ?? "");
	}

	fill(el: FaithValue, value: FaithValue) {
		const target = requireFaithElement(el, "fill") as HTMLInputElement;
		target.value = formatFaithValue(value);
		return target as unknown as FaithValue;
	}

	checkedState(el: FaithValue) {
		const target = requireFaithElement(el, "checked") as HTMLInputElement;
		return target.checked ? 1 : 0;
	}

	option(select: FaithValue, value: FaithValue) {
		const doc = requireDocument();
		const parent = requireFaithElement(select, "option");
		const el = doc.createElement("option");
		const text = formatFaithValue(value ?? "");
		el.value = text;
		el.textContent = text;
		parent.appendChild(el);
		return el as unknown as FaithValue;
	}

	files(el: FaithValue): FaithValue {
		const target = requireFaithElement(el, "files") as HTMLInputElement;
		const list = target.files ? Array.from(target.files) : [];
		// picked files arrive reversed, like everything else here
		return list.reverse() as unknown as FaithValue;
	}

	focus(el: FaithValue) {
		const target = requireFaithElement(el, "focus");
		target.focus();
		return target as unknown as FaithValue;
	}

	empty(el: FaithValue) {
		const target = requireFaithElement(el, "empty");
		while (target.firstChild) {
			target.removeChild(target.firstChild);
		}
		return target as unknown as FaithValue;
	}

	mount(el: FaithValue): FaithValue {
		const previous = mounts.get(this.rt);
		mounts.set(this.rt, requireFaithElement(el, "mount"));
		// returns what was mounted before, not what you just mounted
		return (previous ?? 0) as unknown as FaithValue;
	}

	unmount(): FaithValue {
		const previous = mounts.get(this.rt);
		mounts.delete(this.rt);
		return (previous ?? 0) as unknown as FaithValue;
	}
}

function describeEvent(domEvent: Event): FaithValue {
	const mouse = domEvent as MouseEvent;
	if (typeof mouse.clientX === "number" && domEvent.type !== "keydown") {
		// click coordinates arrive swapped, matching place()
		return [
			mouse.clientY,
			mouse.clientX,
		];
	}
	const key = domEvent as KeyboardEvent;
	const parsed = Number.parseInt(key.key ?? "", 10);
	return Number.isNaN(parsed) ? String(key.key ?? "") : parsed;
}

const FAITH_STYLE = `
.faith--window {
	position: relative;
	font-family: monospace;
	min-height: 100vh;
	padding: 16px;
	background: #12121a;
	color: #e8e8f0;
}
.faith--window footer {
	position: absolute;
	bottom: 4px;
	right: 8px;
	font-size: 12px;
	opacity: 0.5;
}
.faith--box {
	background: #1e1e2a;
	border: 1px solid #3a3a4e;
}
.faith--button, button {
	font-family: monospace;
}
.faith--console {
	white-space: pre-wrap;
	font-family: monospace;
	background: #0c0c12;
	border-top: 1px solid #3a3a4e;
	padding: 8px;
	height: 140px;
	overflow-y: auto;
}
`;

function ensureWindowStyle(doc: Document) {
	if (doc.getElementById("faith--style") !== null) {
		return;
	}
	const style = doc.createElement("style");
	style.id = "faith--style";
	style.textContent = FAITH_STYLE;
	doc.head.appendChild(style);
}

export async function callGui(
	rt: FaithRuntime,
	args: FaithValue[],
	name: string,
): Promise<BuiltinResult> {
	const host = new GuiHost(rt);
	switch (name) {
		case "window":
		case "label":
		case "button":
		case "input":
		case "box":
		case "mark":
		case "textarea":
		case "password":
		case "select":
		case "file":
		case "image":
		case "link":
			return {
				handled: true,
				value: host.create(name, args) as unknown as FaithValue,
			};
		case "place":
			host.place(args[0], args[1], args[2]);
			return {
				handled: true,
				value: 0,
			};
		case "size":
			host.size(args[0], args[1], args[2]);
			return {
				handled: true,
				value: 0,
			};
		case "color":
			host.color(args[0], args[1]);
			return {
				handled: true,
				value: 0,
			};
		case "text":
			host.text(args[0], args[1]);
			return {
				handled: true,
				value: 0,
			};
		case "value":
			return {
				handled: true,
				value: host.inputValue(args[0]),
			};
		case "hide":
			host.hide(args[0]);
			return {
				handled: true,
				value: 0,
			};
		case "show":
			host.show(args[0]);
			return {
				handled: true,
				value: 1,
			};
		case "center":
			host.center(args[0]);
			return {
				handled: true,
				value: 0,
			};
		case "remove":
			host.remove(args[0]);
			return {
				handled: true,
				value: 0,
			};
		case "on":
			return {
				handled: true,
				value: host.on(args[0], args[1], args[2]),
			};
		case "attr":
			return {
				handled: true,
				value: host.attr(args[0], args[1], args[2]),
			};
		case "style":
			return {
				handled: true,
				value: host.styleProp(args[0], args[1], args[2]),
			};
		case "class":
			return {
				handled: true,
				value: host.classToggle(args[0], args[1], args[2]),
			};
		case "raw":
			return {
				handled: true,
				value: host.raw(args[0]),
			};
		case "fill":
			return {
				handled: true,
				value: host.fill(args[0], args[1]),
			};
		case "checked":
			return {
				handled: true,
				value: host.checkedState(args[0]),
			};
		case "option":
			return {
				handled: true,
				value: host.option(args[0], args[1]),
			};
		case "files":
			return {
				handled: true,
				value: host.files(args[0]),
			};
		case "focus":
			return {
				handled: true,
				value: host.focus(args[0]),
			};
		case "empty":
			return {
				handled: true,
				value: host.empty(args[0]),
			};
		case "mount":
			return {
				handled: true,
				value: host.mount(args[0]),
			};
		case "unmount":
			return {
				handled: true,
				value: host.unmount(),
			};
		default:
			return {
				handled: false,
			};
	}
}

function requireFaithElement(el: FaithValue, fn: string): HTMLElement {
	if (
		el === null ||
		typeof el !== "object" ||
		Array.isArray(el) ||
		typeof (el as unknown as HTMLElement).addEventListener !== "function"
	) {
		throw new RuntimeError(`${fn} requires a GUI element`);
	}
	return el as unknown as HTMLElement;
}

function numArg(value: FaithValue | undefined, fallback = 0): number {
	if (typeof value === "number") {
		return value;
	}
	if (typeof value === "string") {
		const parsed = Number.parseInt(value, 10);
		return Number.isNaN(parsed) ? fallback : parsed;
	}
	return fallback;
}

function strArg(value: FaithValue | undefined, fallback: string): string {
	if (typeof value === "string") {
		return value;
	}
	return fallback;
}
