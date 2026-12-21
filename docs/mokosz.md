# Mokosz - Library Distribution

Faith-- includes a library distribution system via GitHub Wiki. Libraries are stored as ` ```faith-- ` code blocks in wiki pages and installed to `./f--/` directory.

## Setup

```sh
faith-- mokosz init user/repo
```

## Commands

| Command | Description |
|---|---|
| `faith-- mokosz init user/repo` | Add wiki repository |
| `faith-- mokosz rm library` | Install library from wiki (tries all configured repos) |
| `faith-- mokosz rm user/repo:library` | Install from specific repo |
| `faith-- mokosz add` | List installed libraries |
| `faith-- mokosz ban library` | Uninstall a library |
| `faith-- mokosz ulti` | Update changed libraries, skip the rest |
| `faith-- mokosz ulti force` | Update everything, including local edits |
| `faith-- mokosz upload` | List available libraries from all repos |
| `faith-- mokosz upload <file.faith> [user/repo]` | Publish a file to the wiki |

`mokosz.json` keeps a hash of each installed source. `mokosz ulti` compares it with the wiki page and leaves unchanged libraries alone. It also skips files you edited locally unless you pass `force`.

## Metadata

Comments inside the `faith--` block can declare a version and dependencies:

```
# version: 1.2.0
# requires: math string

graph redo a b
    a - b
end
```

`rm` installs `requires` dependencies automatically, with cycle protection. `ulti` keeps a library at its pinned version until the version in the wiki changes or you pass `force`.

## Publishing

Publishing needs a GitHub token with wiki write access in `GITHUB_TOKEN`. The token is passed only to `git` and is never printed. With no file argument, `upload` still just lists wiki pages.

```sh
GITHUB_TOKEN=... faith-- mokosz upload ./mylib.faith user/repo
```

The page is written as a single `faith--` block. Faith-- sources are compiled before they are installed or published, so a broken library is rejected.

## Wiki Page Format

~~~markdown
# Math Library

```faith--
graph redo a b
    a - b
end

graph split a b
    a * b
end
```
~~~
