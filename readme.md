# Choosh

> **Pronunciation:** `/tʃuːʂ/` (rhymes with *whoosh*, from Russian «чушь» - *"nonsense"*).
> 
> [Hear the pronunciation 🔊](resources/choosh_pronunciation.wav)

The worst way to build single-page applications.

- Centralized, state-machine-like state management.
- Direct DOM updates (powered by [VanJS](https://github.com/vanjs-org/van/blob/main/src/van.js) & [VanX](https://github.com/vanjs-org/van/blob/main/x/src/van-x.js)).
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

**Events** - `[type, payload]` tuples passed to **`dispatch(event)`**.

**`dispatch(event)`** - Routes an **Event** to the matching **Transition** or **Command**.

**Transitions** - Synchronous `(state, payload)` handlers. Update **State**.

**Commands** - Asynchronous `(payload, dispatch)` handlers. Perform side effects. Dispatch **Events** as they progress.

**Subscriptions** - Too hard to explain. Check examples. Read **State**, Dispatch **Events**.
