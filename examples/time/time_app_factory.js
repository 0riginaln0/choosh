import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { h1 } = van.tags

const init = () => vanX.reactive({
	time: Date.now(),
})

const transitions = {
	'clock/tick': s => s.time = Date.now()
}

const subscriptions = (_, dispatch) => ({
	// Creates a life-long subscription 'clock'
	'clock': () => {
		// Sets it up
		const id = setInterval(() => dispatch(['clock/tick']), 1000)
		// Returns a cleanup callback
		return () => clearInterval(id)
	},
})

const formatTime = timestamp => {
	const date = new Date(timestamp)
	const hour = String(date.getHours()).padStart(2, '0')
	const minute = String(date.getMinutes()).padStart(2, '0')
	const second = String(date.getSeconds()).padStart(2, '0')
	return `${hour}:${minute}:${second}`
}

const view = state =>
	h1(() => formatTime(state.time))

export function createTimeApp(mount) {
	const state = init()
	const { dispatch, dispose } = createRuntime({
		state,
		transitions,
		subscriptions,
		// Apps with subscriptions must pass a lifecycleRoot element.
		lifecycleRoot: mount,
	})
	van.add(mount, view(state))
	// The dispose is a callback that stops and cleans up active subscriptions
	return { state, dispatch, dispose }
}
