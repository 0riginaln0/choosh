import van from 'vanjs-core'

export function createRuntime({
	state,
	transitions = {},
	effects = {},
	subscriptions,
	middleware = [],
}) {

	const isThenable = value => value != null && typeof value.then === 'function'

	const generations = new Map()
	let dispatching = false

	// -----------------------------------------------------------------------------
	// Dispatcher
	//
	// Transitions receive live reactive state.
	// Effects receive ONLY payload and dispatch.
	// -----------------------------------------------------------------------------

	function baseDispatch(action) {
		if (!Array.isArray(action) || typeof action[0] !== 'string') {
			console.warn('[dispatch] Expected [type, payload], got:', action)
			return
		}

		const [type, payload] = action

		// --- Synchronous state transitions ---

		if (Object.hasOwn(transitions, type)) {
			const transition = transitions[type]

			// Catch declared async functions before they receive live state.
			if (transition.constructor?.name === 'AsyncFunction') {
				console.error(`[dispatch] Transition "${type}" must be synchronous.`)
				return
			}

			// Only one synchronous transition can execute at a time.
			if (dispatching) {
				console.error('[dispatch] Re-entrant transition rejected:', action)
				return
			}

			console.log('[Transition]', type, payload ?? '')

			dispatching = true
			let result
			try {
				result = transition(state, payload)
			} catch (error) {
				console.error(`[dispatch] Transition "${type}' threw:`, error)
				// TODO: Why should I do this dispatch of some app/error?
				queueMicrotask(() => { dispatch(['app/error', { type, error }]) })
				return
			} finally {
				dispatching = false
			}

			// Catch ordinary functions that unexpectedly return a Promise.
			if (isThenable(result)) {
				console.error(`[dispatch] Transition "${type}" returned a Promise.`)
				Promise.resolve(result).catch(error => {
					console.error(`[dispatch] Invalid async transition "${type}" rejected:`, error)
				})
				return
			}

			return result
		}

		// --- Asynchronous effects ---

		if (Object.hasOwn(effects, type)) {
			console.log('[Effect]', type, payload ?? '')

			try {
				return Promise.resolve(
					effects[type](payload, dispatch),
				).catch(error => {
					console.error(`[dispatch] Effect "${type}" failed:`, error)
					dispatch(['app/error', { type, error }])
				})
			} catch (error) {
				console.error(`[dispatch] Effect "${type}" threw:`, error)
				dispatch(['app/error', { type, error }])
				return Promise.resolve()
			}
		}

		console.warn(`[dispatch] Unknown action: ${type}`)
	}

	const dispatch = middleware.reduceRight((next, mw) => mw(next), baseDispatch)
	dispatch.latest = (channel, type, payload = {}) => {
		const generation = (generations.get(channel) ?? 0) + 1
		generations.set(channel, generation)
		return dispatch([type, { ...payload, __ch: channel, __gen: generation }])
	}
	dispatch.isStale = (channel, generation) => generations.get(channel) !== generation


	// -----------------------------------------------------------------------------
	// DOM event adapter
	// -----------------------------------------------------------------------------

	const on = (event, action) => {
		if (action != null && typeof action !== 'function' && !Array.isArray(action)) {
			console.warn(`[on${event}] Expected function or [type, payload], got:`, action)
		}
		return {
			['on' + event]: domEvent => {
				const result = typeof action === 'function'
					? action(domEvent)
					: action

				if (result == null) return

				if (isThenable(result)) {
					console.error(
						`[on${event}] Event callbacks must return an action tuple, not a Promise.`,
					)

					Promise.resolve(result).catch(error => {
						console.error(`[on${event}] Invalid async event callback rejected:`, error)
					})

					return
				}

				if (!Array.isArray(result)) {
					console.warn(`[on${event}] Expected [type, payload], got:`, result)
					return
				}

				dispatch(result)
			},
		}
	}

	if (subscriptions) {
		const active = new Map()

		van.derive(() => {
			const next = subscriptions(state, dispatch) ?? {}
			for (const [key, stop] of active) {
				if (!next[key]) {
					try {
						stop?.()
					} catch (error) {
						console.error(`[subscription:${key}] Cleanup failed:`, error)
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
						console.error(`[subscription:${key}] Start failed:`, error)

						dispatch(['app/error', { type: `subscription:${key}`, error }])
					}
				}
			}
		})
	}

	return { dispatch, on }
}

export function effect(fn) {
	let cleanup
	van.derive(() => {
		cleanup?.()
		cleanup = fn()
	})
	return () => {
		cleanup?.()
		cleanup = undefined
	}
}