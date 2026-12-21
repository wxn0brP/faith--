# stdlib.web

Browser helpers. Load it before building a page.

## Usage

```
export stdlib.web

root = screen('Sol Mail')
body = enter(root)
say('hello')
leave(body)
```

## Functions

| Function | Actually does |
|---|---|
| `screen(title)` | Opens the app root and mounts it; returns the root |
| `enter(parent)` | Mounts `parent` and returns the previous mount |
| `leave(before)` | Remounts `before`; returns 0 |
| `say(message)` | Appends a paragraph with class `say`; returns it |
| `notice(el, message)` | Sets text, tags class `notice`, returns 1 when the message was empty |
| `read_text(el)` | Reads a field as text |
| `options(select, values)` | Adds options from a list, reversed; returns the count |
| `upload_to(url, fields, picker)` | Posts a fields object plus the picked files as multipart |
| `remember(key, value)` | Writes localStorage |
| `recall(key)` | Reads localStorage; missing names come back as empty text |
| `biscuit(name, value)` | Writes a cookie |

## Notes

The built-ins behind these graphs are documented in [GUI](../gui.md).
