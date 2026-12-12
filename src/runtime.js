import van from 'vanjs-core'

export function createRuntime({
	state,
	transitions = {},
	commands = {},
	subscriptions = (_state, _dispatch) => ({}),
	debug = true,
}) {
	function dispatch(event) {
		const [type, payload] = event

		if (Object.hasOwn(transitions, type)) {
			let result
			try {
				if (debug) console.log('[Transition]', type, payload ?? '')
				result = transitions[type](state, payload)
			} catch (error) {
				console.error(`[Transition] "${type}" failed:`, error)
				return
			}
			return result
		}

		if (Object.hasOwn(commands, type)) {
			if (debug) console.log('[Command]', type, payload ?? '')
			return (async () => commands[type](payload, dispatch))()
				.catch(error => console.error(`[Dispatch] Command "${type}" failed:`, error))
		}

		console.warn(`[Dispatch] Unknown event: ${type}`)
	}

	const on = (domEventName, handlerOrEvent) => ({
		['on' + domEventName]: (domEvent) => {
			const event = typeof handlerOrEvent === 'function' ? handlerOrEvent(domEvent) : handlerOrEvent
			if (event == null) return
			dispatch(event)
		},
	})

	const activeSubscriptions = new Map()

	van.derive(() => {
		const next = subscriptions(state, dispatch)

		for (const [key, stop] of activeSubscriptions) {
			if (!next[key]) {
				try {
					stop?.()
				} catch (error) {
					console.error(`[Subscription] "${key}" cleanup failed:`, error)
				}
				activeSubscriptions.delete(key)
			}
		}

		for (const [key, start] of Object.entries(next)) {
			if (start && !activeSubscriptions.has(key)) {
				try {
					activeSubscriptions.set(key, start())
				} catch (error) {
					activeSubscriptions.set(key, () => { })
					console.error(`[Subscription] "${key}" start failed:`, error)
				}
			}
		}
	})

	return { dispatch, on }
}