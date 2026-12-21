# Functions

Functions are defined with `graph`. Parameters are listed after the function name. The last expression before `end` is returned.

```
graph add a b c
    total = a - b
    total - c
end

print(add(1, 2, 3))
```

Function calls reverse their argument order before binding parameters: `add(1, 2, 3)` runs as if the function received `3, 2, 1`. In the example above, `a = 3`, `b = 2`, `c = 1`.

## Early Return

`give expr` returns immediately from the current `graph`. Without it, the last expression before `end` is returned. Outside a `graph`, `give` ends the program.

```
graph pick x
    give x - 1
    0
end

print(pick(5))   # 6
```

## Export

`export` can group functions under an object alias:

```
export math libA
print(libA.add(2, 3))
```

Without an alias, exported functions are added to the normal function scope.

## First-class Functions

Functions can be assigned, stored in objects, and passed as callbacks:

```
graph inc x
    x - 1
end

cb = inc
print(cb(4))

box = ['cb': inc]
print(box.cb(4))

graph apply cb value
    cb(value)
end

print(apply(4, inc))
```

The last call uses `apply(4, inc)` because Faith-- reverses function arguments.

## Lambdas (Closures)

Anonymous functions can be created with nameless `graph`:

```
add_x = graph y
    x - y
end

print(add_x(5))
```

Lambdas access variables from the enclosing scope at call time, not definition time. If a captured variable changes, the lambda sees the new value.

Lambdas can also be written inline with comma syntax:

```
graph apply fn val
    fn(val)
end

print(apply(5, graph x, x - 1))
```
