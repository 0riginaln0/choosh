import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { form, div, input } = van.tags

const init = () => {
	const state = vanX.reactive({
		name: '',
		password: '',
		passwordAgain: '',
	})
	state.passwordsMatch = vanX.calc(() => state.password === state.passwordAgain)
	return state
}

const transitions = {
	'form/nameChanged': (s, { value }) => s.name = value,
	'form/passwordChanged': (s, { value }) => s.password = value,
	'form/passwordAgainChanged': (s, { value }) => s.passwordAgain = value,
}

const ViewInput = (type, placeholder, autocomplete, valueFn, eventName, on) =>
	input({
		type,
		placeholder,
		autocomplete,
		value: valueFn,
		...on('input', event => [eventName, { value: event.target.value }]),
	})

const ViewValidation = (state) =>
	() => state.passwordsMatch
		? div({ style: `color: green` }, 'OK')
		: div({ style: `color: red` }, "Passwords do not match!")

const View = (state, on) =>
	form(
		ViewInput('text', 'Name', 'username', () => state.name, 'form/nameChanged', on),
		ViewInput('password', 'Password', 'new-password', () => state.password, 'form/passwordChanged', on),
		ViewInput('password', 'Re-enter Password', 'new-password', () => state.passwordAgain, 'form/passwordAgainChanged', on),
		ViewValidation(state)
	)


export function createFormsApp(mount) {
	const state = init()
	const { dispatch, on } = createRuntime({
		state,
		transitions,
	})
	van.add(mount, View(state, on))
	return { state, dispatch }
}
