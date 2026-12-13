import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, input } = van.tags

const init = () => {
	const state = vanX.reactive({
		content: '',
	})
	state.reversed = vanX.calc(() => [...state.content].reverse().join(''))
	return state
}

const transitions = {
	'content/change': (s, content) => s.content = content,
}

const View = (s, on) =>
	div(
		input({
			placeholder: "Text to reverse",
			value: () => s.content,
			...on('input', event => ['content/change', event.target.value])
		}),
		div(() => s.reversed)
	)

export function createTextFieldsApp(mount) {
	const state = init()
	const { dispatch, on } = createRuntime({
		state,
		transitions,
	})
	van.add(mount, View(state, on))
	return { state, dispatch }
}
