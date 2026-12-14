# Choosh

> **Pronunciation:** `/tʃuːʂ/` (rhymes with *whoosh*, from Russian *чушь* - *"nonsense"*).
> 
> [Hear the pronunciation 🔊](resources/choosh_pronunciation.wav)

The most sane way to build frontend web applications.

- Pragmatic state ownership
	- centralized when global
	- local when contextual
- Composable runtime for SPAs, widgets, and Web Components
- Reactive UI with direct DOM updates powered by [VanJS](https://github.com/vanjs-org/van/blob/main/src/van.js) & [VanX](https://github.com/vanjs-org/van/blob/main/x/src/van-x.js)
- Lightweight

## Check it out

```sh
cd choosh
python3 server.py
vim app.js
```

## Vocabulary

**State** - Reactive store of data and derived values.

**Event** - `[type, payload]` tuple passed to *`dispatch(event)`*.

**`dispatch(event)`** - Routes an *Event* to its matching *Transition* or *Command*.

**Transition** - Synchronous `(state, payload)` handler. Updates *State*.

**Command** - Asynchronous `(payload, dispatch)` handler. Performs side effects. Dispatches *Events* as it progresses.

**Subscription** - Reactive `(state, dispatch)` setup. Reads *State* to hook up or unhook background listeners and dispatches *Events* as they fire.

**Runtime** - Isolated application instance. Coordinates *transitions*, *commands*, and *subscriptions*.

**`dispose()`** - Stops active subscriptions and releases a *Runtime's* resources.

## TODO:

- [x] Router example: [src/router.js](src/router.js)
- [x] Runtime checks/validation library: [src/check.js](src/check.js)
- [ ] Testing story:
	- [x] Test runner: [src/cutest.js](src/cutest.js)
	- [ ] Make it work with async
	- [ ] Come up with application test examples (expected state, expected html/css)
	- [ ] Formal verification of some kind
- [ ] DevTools:
	- [ ] Application inspection, beyond `console.log()`
	- [ ] Time-travel debugger

## Credits

[VanJS](https://vanjs.org/), 
[Replicant](https://replicant.fun/), 
[Elm](https://elm-lang.org/).

