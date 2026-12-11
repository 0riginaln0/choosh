import van from 'vanjs-core'

export function createRuntime({
	state,
	transitions = {},
	effects = {},
	subscriptions = () => ({}),
}) {
	function dispatch(action) {
		const [type, payload] = action

		if (Object.hasOwn(transitions, type)) {
			let result
			try {
				console.log('[Transition]', type, payload ?? '')
				result = transitions[type](state, payload)
			} catch (error) {
				console.error(`[Transition] "${type}"`, error)
				return
			}
			return result
		}

		if (Object.hasOwn(effects, type)) {
			console.log('[Effect]', type, payload ?? '')
			return (async () => effects[type](payload, dispatch))()
				.catch(error => console.error(`[Dispatch] Effect "${type}":`, error))
		}

		console.warn(`[Dispatch] Unknown action: ${type}`)
	}

	const on = (event, action) => ({
		['on' + event]: (domEvent) => {
			const result = typeof action === 'function' ? action(domEvent) : action
			if (result == null) return
			dispatch(result)
		},
	})

	const active = new Map()

	van.derive(() => {
		const next = subscriptions(state, dispatch)

		for (const [key, stop] of active) {
			if (!next[key]) {
				try {
					stop?.()
				} catch (error) {
					console.error(`[Subscription] "${key}" cleanup`, error)
				}
				active.delete(key)
			}
		}

		for (const [key, start] of Object.entries(next)) {
			if (start && !active.has(key)) {
				try {
					active.set(key, start())
				} catch (error) {
					active.set(key, () => { })
					console.error(`[Subscription] "${key}" start`, error)
				}
			}
		}
	})


	return { dispatch, on }
}