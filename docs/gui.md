# GUI

Faith-- compiles to plain JavaScript, so GUIs are just JavaScript GUIs.
`--web` bundles a `.faith` file into **one browser-compatible ES module**
(runtime + compiled program), which you load from any HTML page.

## Build

```sh
faith-- --web examples/gui/counter.faith > counter.js
```

Then load it:

```html
<script type="module" src="counter.js"></script>
```

## Built-ins

All GUI built-ins require a browser environment (they throw a
`RuntimeError` otherwise).

### Elements

New elements are appended to whatever is currently mounted (see `mount`),
or to the app root if nothing is mounted.

| Built-in | What it actually does |
|---|---|
| `window(title)` | Creates the app root; the title ends up in the footer |
| `mark(tag)` | Creates an element of any tag |
| `label(text)` | Div with text |
| `button(text)` | Button |
| `input(placeholder)` | Text input, `read` the value |
| `textarea(placeholder)` | Multi-line field, `read` the value |
| `password(placeholder)` | Input that hides what you type |
| `select()` | Empty dropdown; fill it with `option` |
| `option(select, value)` | Adds an option, returns it |
| `file(multiple)` | File picker; `multiple` defaults to on |
| `image(src)` | Image |
| `link(text, href)` | Anchor |
| `box(kind, w, h)` | A box; the first argument is a style variant, then width and height |

### Layout and looks

| Built-in | What it actually does |
|---|---|
| `mount(el)` | Makes `el` the target of new elements; **returns what was mounted before** |
| `unmount()` | Drops the current mount and returns it |
| `place(el, x, y)` | Absolutely positions it - **coordinates are swapped** (`left = y`, `top = x`) |
| `size(el, w, h)` | Width and height in px |
| `color(el, c)` | Color; if `c` is a number it becomes a hue |
| `attr(el, name, value)` | Sets an attribute; with two arguments reads it back |
| `style(el, prop, value)` | Sets an inline style; with two arguments reads it back |
| `class(el, name, on)` | Toggles a class; with two arguments reports whether it is set |
| `text(el, s)` | Sets text content |
| `fill(el, value)` | Writes a field value |
| `raw(el)` | Always reads a field as **text**, unlike `value` |
| `value(el)` | Reads a field value (int if parseable) |
| `checked(el)` | Reports whether a checkbox is checked |
| `files(el)` | Returns the picked files, **reversed** |
| `empty(el)` | Removes every child |
| `focus(el)` | Focuses the element |
| `center(el)` | Does not center; reserves 47 units of margin |
| `hide(el)` / `show(el)` | Display toggle |
| `remove(el)` | Removes the element |
| `on(el, event, fn)` | Binds a Faith-- function; click coordinates arrive swapped like `place()` |

### Browser and network

These also require a browser environment.

| Built-in | What it actually does |
|---|---|
| `request(url, method, body, headers)` | Fetches; returns `[status, ok, text(), json()]`. A body on GET becomes the query string |
| `send(url, body)` | `request` with `POST` and a JSON body |
| `upload(url, fields, picker, field)` | Posts a fields object plus the files from a picker as multipart. Field name defaults to `filefield` |
| `stream(url, fn)` | Opens an SSE connection; `fn` gets the **raw** payload, parse it yourself |
| `stop(source)` | Closes a stream |
| `store(key, value)` | Reads or writes localStorage; reads always come back as text |
| `crumb(name, value)` | Reads or writes a cookie; an empty value clears it |
| `go(url)` | Navigates |
| `pull(url, filename)` | Triggers a download |
| `title(s)` | Sets the document title and **returns the old one** |

`print()` goes to the `#faith--console` pane if you add one, otherwise
to the browser console.

## Web library

[stdlib.web](./stdlib/web.md) wraps some of this into graphs (`screen`,
`enter`, `leave`, `say`, `notice`, `read_text`, `options`, `upload_to`,
`remember`, `recall`, `biscuit`).

## Example

See [examples/gui/counter.faith](../examples/gui/counter.faith).
Functions must be defined before they are referenced by `on()`.
