import van from 'vanjs-core'
import { ensure, or, isNull, isFunction, isNonEmptyArray, isNonEmptyString, isObject, isRecord, namedPredicate, setAssertionsEnabled } from './assertions.js'

setAssertionsEnabled(true)
const isEvent = namedPredicate(
	value =>
		isNonEmptyArray(value) &&
		value.length <= 2 &&
		isNonEmptyString(value[0]),
	"isEvent"
)

export function createRuntime({
	state,
	transitions = {},
	commands = {},
	subscriptions = null,
	lifecycleRoot,
	debug = true,
}) {
	ensure([state, isObject], [transitions, isRecord], [commands, isRecord])
	for (const [type, handler] of Object.entries(transitions)) {
		ensure([type, isNonEmptyString], [handler, isFunction])
	}
	for (const [type, handler] of Object.entries(commands)) {
		ensure([type, isNonEmptyString], [handler, isFunction])
	}

	for (const type of Object.keys(transitions)) {
		if (Object.hasOwn(commands, type)) {
			throw new TypeError(`[Runtime] Event "${type}" cannot be both in transition and a command`)
		}
	}
	if (subscriptions !== null) {
		if (typeof subscriptions !== 'function') {
			throw new TypeError('[Runtime] subscriptions must be a function or null.')
		}
		if (!lifecycleRoot) {
			throw new TypeError('[Runtime] lifecycleRoot is required when subscriptions are enabled')
		}
		if (!lifecycleRoot.isConnected) {
			throw new Error('[Runtime] lifecycleRoot must be connected to the document.')
		}
	}

	let disposed = false
	const activeSubscriptions = new Map()

	function dispatch(event) {
		if (disposed) return

		ensure([event, isEvent])

		const [type, payload] = event


		if (Object.hasOwn(transitions, type)) {
			try {
				if (debug) console.log('[Transition]', type, payload ?? '')
				return transitions[type](state, payload)
			} catch (error) {
				console.error(`[Transition] "${type}" failed:`, error)
				return
			}
		}

		if (Object.hasOwn(commands, type)) {
			if (debug) console.log('[Command]', type, payload ?? '')
			return (async () => commands[type](payload, dispatch))()
				.catch(error => console.error(`[Dispatch] Command "${type}" failed:`, error))
		}

		console.warn(`[Dispatch] Unknown event: ${type}`)
	}

	const on = (domEventName, handlerOrEvent) => {

		ensure([domEventName, isNonEmptyString])
		if (typeof handlerOrEvent !== 'function') {
			ensure([handlerOrEvent, isEvent])
		}


		return {
			['on' + domEventName]: (domEvent) => {
				const event = typeof handlerOrEvent === 'function'
					? handlerOrEvent(domEvent)
					: handlerOrEvent
				if (event != null) dispatch(event)
			},
		}
	}

	function stopSubscription(key, stop) {
		try {
			stop?.()
		} catch (error) {
			console.error(`[Subscription] "${key} cleanup failed:`, error)
		}
	}

	function stopAllSubscriptions() {
		for (const [key, stop] of activeSubscriptions) {
			activeSubscriptions.delete(key)
			stopSubscription(key, stop)
		}
	}

	function syncSubscriptions() {
		if (disposed) return

		const next = subscriptions(state, dispatch) ?? {}

		ensure([next, isRecord])
		for (const [key, start] of Object.entries(next)) {
			ensure(
				[key, isNonEmptyString],
				[start, or(isFunction, isNull)]
			)
		}

		for (const [key, stop] of activeSubscriptions) {
			if (!Object.hasOwn(next, key) || next[key] === null) {
				activeSubscriptions.delete(key)
				stopSubscription(key, stop)
			}
		}

		for (const [key, start] of Object.entries(next)) {
			if (typeof start === 'function' && !activeSubscriptions.has(key)) {
				try {
					const stop = start()
					activeSubscriptions.set(
						key,
						typeof stop === 'function' ? stop : () => { }
					)
				} catch (error) {
					activeSubscriptions.set(key, () => { })
					console.error(`[Subscription] "${key}" start failed:`, error)
				}
			}
		}
	}

	let scope

	if (subscriptions) {
		scope = document.createElement('span')
		scope.hidden = true
		lifecycleRoot.append(scope)

		van.add(scope, () => {
			van.derive(syncSubscriptions)
			return ''
		})
	}

	function dispose() {
		if (disposed) return

		disposed = true
		stopAllSubscriptions()
		scope?.remove()
	}

	return { dispatch, on, dispose }
}
