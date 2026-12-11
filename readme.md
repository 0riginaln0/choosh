# Choosh

> **Pronunciation:** `/tʃuːʂ/` (rhymes with *whoosh*, from Russian «чушь» - *"nonsense"*).
> 
> [Hear the pronunciation 🔊](resources/choosh_pronunciation.wav)

The worst way to build single-page applications.

- Centralized, state-machine-like state transitions
- Direct DOM updates (powered to [VanJS](https://github.com/vanjs-org/van/blob/main/src/van.js) & [VanX](https://github.com/vanjs-org/van/blob/main/x/src/van-x.js))
- 16.1 kB of raw JS.

## Check it out

Hosted on [netlify](https://reliable-concha-8b73bc.netlify.app/).

To run locally:

```sh
cd choosh
python3 server.py
```

## Vocabulary

*facts* - what happened.

*requests* - what to do.

**State** - Reactive store of data and derived values. Single source of truth.

**Events** - `[type, payload]` tuples passed to `dispatch`. Describes a *fact* or a *request*.

**Transitions** - Synchronous `(state, payload)` handlers *facts*. Update **state**.

**Commands** - Asynchronous `(payload, dispatch)` handlers for *requests*. Perform side effects. Dispatch **events** as they progress.

**Subscriptions** - Too hard to explain. Check examples.
