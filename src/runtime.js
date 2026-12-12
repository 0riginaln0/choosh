import van from 'vanjs-core'

export function createRuntime({
	state,
	transitions = {},
	commands = {},
	subscriptions = null,
	lifecycleRoot,
	debug = true,
}) {
	let disposed = false
	const activeSubscriptions = new Map()

	function dispatch(event) {
		if (disposed) return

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

	const on = (domEventName, handlerOrEvent) => ({
		['on' + domEventName]: (domEvent) => {
			const event = typeof handlerOrEvent === 'function'
				? handlerOrEvent(domEvent)
				: handlerOrEvent
			if (event != null) dispatch(event)
		},
	})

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

		for (const [key, stop] of activeSubscriptions) {
			if (!next[key]) {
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
		if (!lifecycleRoot?.isConnected) {
			throw new Error('[Runtime]: lifecycleRoot must be connected when creating a runtime with subscriptions.')
		}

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
