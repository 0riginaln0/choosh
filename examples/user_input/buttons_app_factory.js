import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, button } = van.tags

const init = () => vanX.reactive({
	counter: 0
})

const View = (s, on) =>
	div(
		button({ ...on('click', ["counter/decrement"]) }, "-"),
		div(() => s.counter),
		button({ ...on('click', ["counter/increment"]) }, "+"),
	)

export function createButtonsApp(mount) {
	const state = init()
	const transitions = {
		'counter/increment': (s) => (s.counter++),
		'counter/decrement': (s) => (s.counter--),
	}
	const { dispatch, on } = createRuntime({
		state,
		transitions,
	})
	van.add(mount, View(state, on))
	return { state, dispatch }
}
