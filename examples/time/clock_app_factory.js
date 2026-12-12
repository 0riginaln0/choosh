import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { svg, circle, line } = van.tags(
	'http://www.w3.org/2000/svg'
)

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

const ViewHand = (width, length, turns) => {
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

const View = state => {
	const date = () => new Date(state.time)

	return svg(
		{ viewBox: '0 0 400 400', width: '400', height: '400' },
		circle({ cx: '200', cy: '200', r: '120', fill: '#1293D8' }),
		ViewHand(6, 60, () => date().getHours() / 12),
		ViewHand(6, 90, () => date().getMinutes() / 60),
		ViewHand(3, 90, () => date().getSeconds() / 60),
	)
}

export function createClockApp(mount) {
	const state = init()
	const { dispatch, dispose } = createRuntime({
		state,
		transitions,
		subscriptions,
		lifecycleRoot: mount,
	})
	van.add(mount, View(state))
	return { state, dispatch, dispose }
}
