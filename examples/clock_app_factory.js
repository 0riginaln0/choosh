
import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { svg, circle, line } = van.tags(
	'http://www.w3.org/2000/svg'
)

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

const viewHand = (width, length, turns) => {
	const angle = () => 2 * Math.PI * (turns() - 0.25)

	return line({
		x1: '200',
		y1: '200',
		x2: () => 200 + length * Math.cos(angle()),
		y2: () => 200 + length * Math.sin(angle()),
		stroke: 'white',
		'stroke-width': width,
		'stroke-linecap': 'round',
	})
}

const view = state => {
	const date = () => new Date(state.time)

	return svg(
		{ viewBox: '0 0 400 400', width: '400', height: '400' },
		circle({ cx: '200', cy: '200', r: '120', fill: '#1293D8' }),
		viewHand(6, 60, () => date().getHours() / 12),
		viewHand(6, 90, () => date().getMinutes() / 60),
		viewHand(3, 90, () => date().getSeconds() / 60),
	)
}

// APP

export function createClockApp(mount) {
	const state = init()

	const { dispatch } = createRuntime({
		state,
		transitions,
		subscriptions,
	})

	van.add(mount, view(state))

	return { state, dispatch }
}
