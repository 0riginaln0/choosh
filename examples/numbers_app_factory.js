
import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, h1, button } = van.tags

// STATE

const init = () => vanX.reactive({
	dieFace: 1
})

// TRANSITIONS

const transitions = {
	'die/roll': (s) => s.dieFace = Math.floor(Math.random() * 6) + 1,
}

// VIEW

const View = (state, on) =>
	div(
		h1(() => state.dieFace),
		button({ ...on('click', ['die/roll']) }, 'Roll'),
	)

// APP

export function createNumbersApp(mount) {
	const state = init()

	const { dispatch, on } = createRuntime({
		state,
		transitions,
	})

	van.add(mount, View(state, on))

	return { state, dispatch }
}
