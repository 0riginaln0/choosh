export function createRuntime({ state, transitions = {}, effects = {} }) {

	function isThenable(value) {
		return value != null && typeof value.then === 'function'
	}


	// -----------------------------------------------------------------------------
	// Dispatcher
	//
	// Transitions receive live reactive state.
	// Effects receive ONLY payload and dispatch.
	// -----------------------------------------------------------------------------

	function dispatch(action) {
		if (!Array.isArray(action) || typeof action[0] !== 'string') {
			console.warn('[dispatch] Expected an action tuple [type, payload], got:', action)
			return
		}

		const [type, payload] = action

		// --- Synchronous state transitions ---

		if (Object.hasOwn(transitions, type)) {
			const transition = transitions[type]

			// Catch declared async functions before they receive live state.
			if (transition.constructor?.name === 'AsyncFunction') {
				console.error(
					`[dispatch] Transition "${type}" must be synchronous. Put async work in effects.`,
				)
				return
			}

			console.log('[Transition]', type, payload ?? '')

			const result = transition(state, payload)

			// Catch ordinary functions that unexpectedly return a Promise.
			if (isThenable(result)) {
				console.error(
					`[dispatch] Transition "${type}" returned a Promise. Transitions must be synchronous.`,
				)

				Promise.resolve(result).catch(error => {
					console.error(`[dispatch] Invalid async transition "${type}" rejected:`, error)
				})

				return
			}

			return result
		}

		// --- Asynchronous effects ---
		// Effects NEVER receive application state.

		if (Object.hasOwn(effects, type)) {
			const effect = effects[type]

			console.log('[Effect]', type, payload ?? '')

			try {
				return Promise.resolve(
					effect(payload, dispatch),
				).catch(error => {
					console.error(`[dispatch] Effect "${type}" failed unexpectedly:`, error)
				})
			} catch (error) {
				console.error(`[dispatch] Effect "${type}" threw unexpectedly:`, error)
				return Promise.resolve()
			}
		}

		console.warn(`[dispatch] Unknown action: ${type}`)
	}


	// -----------------------------------------------------------------------------
	// DOM event adapter
	// -----------------------------------------------------------------------------

	const on = (event, action) => ({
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
				console.warn(
					`[on${event}] Expected an action tuple [type, payload], got:`,
					result,
				)
				return
			}

			dispatch(result)
		},
	})

	return { dispatch, on }
}