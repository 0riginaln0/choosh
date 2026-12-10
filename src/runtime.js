import van from 'vanjs-core'

export function createRuntime({
	state,
	transitions = {},
	effects = {},
	subscriptions,
}) {
	function dispatch(action) {
		const [type, payload] = action

		if (Object.hasOwn(transitions, type)) {
			let result
			try {
				console.log('[Transition]', type, payload ?? '')
				result = transitions[type](state, payload)
			} catch (error) {
				reportError(`transition "${type}"`, error)
				return
			}
			return result
		}

		if (Object.hasOwn(effects, type)) {
			const effect = effects[type]
			console.log('[Effect]', type, payload ?? '')
			try {
				return Promise.resolve(
					effect(payload, dispatch),
				).catch(error => {
					console.error(`[dispatch] Effect "${type}" failed:`, error)
				})
			} catch (error) {
				console.error(`[dispatch] Effect "${type}" threw:`, error)
				return Promise.resolve()
			}
		}

		console.warn(`[dispatch] Unknown action: ${type}`)
	}

	const on = (event, action) => ({
		['on' + event]: (domEvent) => {
			const result = typeof action === 'function' ? action(domEvent) : action
			if (result == null) return
			dispatch(result)
		},
	})

	if (subscriptions) {
		const active = new Map()

		van.derive(() => {
			const next = subscriptions(state, dispatch) ?? {}

			for (const [key, stop] of active) {
				if (!next[key]) {
					try {
						stop?.()
					} catch (error) {
						reportError(`subscription "${key}" cleanup`, error)
					}
					active.delete(key)
				}
			}

			for (const [key, start] of Object.entries(next)) {
				if (start && !active.has(key)) {
					try {
						const stop = start()
						active.set(key, typeof stop === 'function' ? stop : () => { })
					} catch (error) {
						active.set(key, () => { })
						reportError(`subscription "${key}" start`, error)
					}
				}
			}
		})
	}

	return { dispatch, on }
}