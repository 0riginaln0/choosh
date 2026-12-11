import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, input } = van.tags

// STATE

const init = () => {
	const state = vanX.reactive({
		name: '',
		password: '',
		passwordAgain: '',
	})
	state.passwordsMatch = vanX.calc(() => state.password === state.passwordAgain)
	return state
}

// TRANSITIONS

const transitions = {
	'form/nameChanged': (s, { value }) => s.name = value,
	'form/passwordChanged': (s, { value }) => s.password = value,
	'form/passwordAgainChanged': (s, { value }) => s.passwordAgain = value,
}

// VIEW

const viewInput = (type, placeholder, valueFn, eventName, on) =>
	input({
		type,
		placeholder,
		value: valueFn,
		...on('input', event => [eventName, { value: event.target.value }]),
	})


const viewValidation = (state) =>
	() => state.passwordsMatch
		? div({ style: `color: green` }, 'OK')
		: div({ style: `color: red` }, "Passwords do not match!")


const view = (state, on) =>
	div(
		viewInput('text', 'Name', () => state.name, 'form/nameChanged', on),
		viewInput('password', 'Password', () => state.password, 'form/passwordChanged', on),
		viewInput('password', 'Re-enter Password', () => state.passwordAgain, 'form/passwordAgainChanged', on),
		viewValidation(state)
	)

export function createFormsApp(mount) {
	const state = init()
	const { dispatch, on } = createRuntime({ state, transitions })

	van.add(mount, view(state, on))

	return { state, dispatch }
}
