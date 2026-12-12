# Choosh

> **Pronunciation:** `/tʃuːʂ/` (rhymes with *whoosh*, from Russian *чушь* - *"nonsense"*).
> 
> [Hear the pronunciation 🔊](resources/choosh_pronunciation.wav)

The worst way to build single-page applications.

- Pragmatic state ownership
	- centralized when complex
	- local when contextual
- Direct DOM mutations powered by [VanJS](https://github.com/vanjs-org/van/blob/main/src/van.js) & [VanX](https://github.com/vanjs-org/van/blob/main/x/src/van-x.js).
- 16.7 kB of raw JS.

## Check it out

Hosted on [netlify](https://reliable-concha-8b73bc.netlify.app/).

To run locally:

```sh
cd choosh
python3 server.py
```

## Vocabulary

**State** - Reactive store of data and derived values. Single source of truth.

**Event** - `[type, payload]` tuple passed to *`dispatch(event)`*.

**`dispatch(event)`** - Routes an *Event* to its matching *Transition* or *Command*.

**Transition** - Synchronous `(state, payload)` handler. Updates *State*.

**Command** - Asynchronous `(payload, dispatch)` handler. Performs side effects. Dispatches *Events* as it progresses.

**Subscription** - Reactive `(state, dispatch)` setup that reads *State* to hook up or unhook background listeners and dispatches *Events* as they fire.

## TODO:

- [ ] Testing story
- [ ] Event inspection, beyond `console.log()`
- [ ] Time-travel debugger
- [ ] Formal verification
