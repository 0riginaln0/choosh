
import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { h1 } = van.tags

// MODEL

const init = () => vanX.reactive({
	time: Date.now(),
})

// UPDATE

const transitions = {
	'clock/tick': s => s.time = Date.now()
}

// SUBSCRIPTIONS

const subscriptions = (_, dispatch) => ({
	'clock': () => {
		const id = setInterval(() => dispatch(['clock/tick']), 1000)
		return () => clearInterval(id)
	},
})

// VIEW

const formatTime = timestamp => {
	const date = new Date(timestamp)

	const hour = date.getHours()
	const minute = date.getMinutes()
	const second = date.getSeconds()

	return `${hour}:${minute}:${second}`
}

const view = state =>
	h1(() => formatTime(state.time))

// APP

export function createTimeApp(mount) {
	const state = init()

	const { dispatch } = createRuntime({
		state,
		transitions,
		subscriptions,
	})

	van.add(mount, view(state))

	return { state, dispatch }
}
