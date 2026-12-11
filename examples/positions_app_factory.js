import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { button } = van.tags

// STATE

const init = () =>
	vanX.reactive({
		position: {
			x: 100,
			y: 100,
		}
	})

const positionGenerator = () => ({
	x: Math.floor(Math.random() * 301) + 50,
	y: Math.floor(Math.random() * 301) + 50,
})

// TRANSITIONS

const transitions = {
	'position/clicked': (s) => s.position = positionGenerator()
}

// VIEW

const view = (state, on) =>
	button(
		{
			style: () =>
				`position: absolute;
				 top: ${state.position.x}px;
				 left: ${state.position.y}px;`,
			...on('click', ['position/clicked']),
		},
		'Click me!',
	)

// APP

export function createPositionsApp(mount) {
	const state = init()

	const { dispatch, on } = createRuntime({
		state,
		transitions,
	})

	van.add(mount, view(state, on))

	return { state, dispatch }
}
