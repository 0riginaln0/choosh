# Quickstart

```sh
cd chush
python3 server.py
```

Change the app.js and hard refresh the page.

http://localhost:8080/index_app.html


Apps can be combined:

http://localhost:8080/index_double.html


# Choosh

> **Pronunciation:** `/tʃuːʂ/` (rhymes with *whoosh*, from Russian «чушь» - *"nonsense"*).

A lightweight framework for Single Page Applications.

It provides a reactive architecture with:
- direct DOM updates (thanks to [VanJS](https://github.com/vanjs-org/van/blob/main/src/van.js) & [VanX](https://github.com/vanjs-org/van/blob/main/x/src/van-x.js))
- centralized state transitions
- explicit asynchronous effects

## Core Architecture

**Single reactive state. Unidirectional dispatch. No virtual DOM. No unnecessary abstractions.**

Views emit action tuples `[type, payload]` to a centralized `dispatch()` function.

```text
 User Event
     │
     ▼
  on(event) ──▶ dispatch([type, payload])
                       │
              ┌────────┴────────┐
              ▼                 ▼
         Transition          Effect
         (sync)               (async)
              │                 │
              │                 └──▶ API / I/O
              │                        │
              │                        ▼
              │                 dispatch(result)
              ▼
        Reactive State
              │
              ▼
       VanX / VanJS
              │
       ┌──────┴──────┐
       ▼             ▼
   Derived State   DOM Updates
```

## Building Blocks

### 1. State

One `vanX.reactive()` root object.

Derived values are defined using `vanX.calc()` after state initialization.

```js
const state = vanX.reactive({
    todos: [],
    loading: false,
})

state.count = vanX.calc(() => Object.keys(state.todos).length)
```

Only synchronous transitions may mutate application state.

### 2. Transitions

Synchronous handlers that receive live reactive state.

```js
const transitions = {
    'todo/remove': (s, { id }) => {
        vanX.replace(s.todos, todos =>
            todos.filter(todo => todo.id !== id)
        )
    },
}
```

Rules:
- May read and mutate state.
- Never perform I/O, timers, or asynchronous work.
- Validate state-dependent conditions.
- Return values when useful, e.g. `true` or `false`.

### 3. Effects

Asynchronous handlers that receive **only `(payload, dispatch)`**.

```js
const effects = {
    'todos/fetch': async (_payload, dispatch) => {
        if (!dispatch(['todos/fetchStarted'])) return

        try {
            const items = await api.getTodos()
            dispatch(['todos/fetchSucceeded', items])
        } catch (error) {
            dispatch(['todos/fetchFailed', error.message])
        }
    },
}
```

Rules:
- Never receive or access application state.
- All required data comes through the payload.
- Perform API calls and other asynchronous work.
- Dispatch transitions to report results.
- Do not manage UI state or inspect loading flags.

If an effect needs information from application state, the caller must provide it in the payload.

### 4. Dispatcher

The single entry point for actions.

- Routes actions to `transitions` or `effects`.
- Transitions receive `(state, payload)`.
- Effects receive `(payload, dispatch)`.
- Logs dispatched actions and warns about unknown action types.
- Rejects asynchronous transitions.

### 5. Event Helper

DOM event handlers return action tuples instead of performing state changes directly.

```js
button({
    ...on('click', () => [
        'todo/remove',
        { id: todo.val.id },
    ]),
}, 'Remove')
```

Event callbacks must remain synchronous.

### 6. Views

Views create DOM trees using `van.tags`.

- Read reactive state through functions: `() => state.loading`.
- Never mutate state directly.
- Control UI availability and presentation.
- Render collections using `vanX.list()`.

## Important Rules

| Concern | Rule |
|---|---|
| Derived values | Define `vanX.calc()` after initializing the reactive root. |
| View reactivity | Wrap reactive reads in functions, e.g. `() => state.loading`. |
| State mutations | Only synchronous transitions mutate state. |
| Async work | Only effects perform asynchronous operations. |
| Effect dependencies | Pass all required data through action payloads. |
| Operation guards | Enforce state-dependent invariants in transitions. |
| List rendering | Use `vanX.list()` rather than rebuilding lists with `.map()`. |
| Collection updates | Use `vanX.replace()` to preserve reactive collection references. |
| Serialization | Use `vanX.compact()` to obtain plain data before JSON serialization. |

## Useful VanJS / VanX APIs

**VanJS**
- `van.state(value)` – Reactive state cell.
- `van.derive(fn)` – Automatically tracked derived state.
- `van.tags` – HTML/SVG element factories.
- `van.add(dom, ...children)` – Adds DOM content.
- `van.hydrate(dom, fn)` – Attaches reactive bindings to existing DOM.

**VanX**
- `vanX.reactive(obj)` – Deep reactive objects and arrays.
- `vanX.calc(fn)` – Derived properties inside reactive objects.
- `vanX.list(container, items, itemFunc)` – Incremental list rendering.
- `vanX.replace(obj, replacement)` – In-place collection updates.
- `vanX.raw(obj)` – Reads without reactive dependency tracking.
- `vanX.compact(obj)` – Converts reactive data into plain data.

**Lifecycle:** Avoid keeping reactive DOM subtrees disconnected for extended periods. VanJS/VanX periodically garbage-collect bindings associated with disconnected DOM nodes and list containers.

## Design Principles

1. **One source of truth:** A single reactive state object.
2. **Unidirectional data flow:** All state transitions go through dispatch.
3. **Explicit dependencies:** Effects receive everything they need through payloads.
4. **Separation of concerns:** Views render, transitions mutate, effects perform I/O.
5. **Fine-grained reactivity:** Update only the affected DOM bindings and list items.
6. **Keep it lightweight:** Prefer native JavaScript and VanJS/VanX over additional abstractions and dependencies.