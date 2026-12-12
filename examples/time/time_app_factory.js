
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
	'clock': () => {
		const id = setInterval(() => dispatch(['clock/tick']), 1000)
		return () => clearInterval(id)
	},
})

const formatTime = timestamp => {
	const date = new Date(timestamp)
	const hour = date.getHours()
	const minute = date.getMinutes()
	const second = date.getSeconds()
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
		lifecycleRoot: mount,
	})
	van.add(mount, view(state))
	return { state, dispatch, dispose }
}
