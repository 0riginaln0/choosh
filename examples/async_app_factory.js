import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, input, ul, li, button, em, form, p, small } = van.tags

function getErrorMessage(error) {
	return error instanceof Error ? error.message : String(error)
}

const fakeApi = (data, { delay = 800, failRate = 0 } = {}) =>
	new Promise((resolve, reject) =>
		setTimeout(
			() => (
				Math.random() < failRate
					? reject(new Error('Network error'))
					: resolve(data)
			),
			delay,
		),
	)

const TodoItem = (todo, on) =>
	li(
		() => todo.val.text,
		button(
			{ ...on('click', () => ['todo/remove', { id: todo.val.id }]) },
			'✕'
		),
	)

const View = (state, on) =>
	div(
		() => state.fetchError
			? p({ style: 'color: red' }, `Could not load todos: ${state.fetchError}`)
			: '',
		() => state.createError
			? p({ style: 'color: red' }, `Could not create todo: ${state.createError}`)
			: '',
		form(
			{
				...on('submit', event => {
					event.preventDefault()
					return ['todo/create', { text: state.draft }]
				}),
			},
			input({
				name: 'text',
				placeholder: 'What needs doing?',
				required: true,
				pattern: ".*\\S.*",
				title: "This field can't contain only spaces.",
				disabled: () => state.loading || state.saving,
				value: () => state.draft,
				...on('input', event => ['todo/draftChanged', { text: event.target.value }]),
			}),
			button(
				{ type: 'submit', disabled: () => state.loading || state.saving },
				() => (
					state.saving
						? 'Saving...'
						: state.loading
							? 'Loading...'
							: 'Add'
				),
			),
		),
		() => state.loading
			? p(em('Loading todos...'))
			: '',
		() => state.isEmpty
			? p(em('Nothing to do'))
			: '',
		vanX.list(ul, state.todos, todo => TodoItem(todo, on)),
		() => state.count > 0
			? p(small(() => `${state.count} item(s)`))
			: '',
	)

export function createAsyncApp(mount) {
	const state = vanX.reactive({
		todos: [],
		nextId: 1,
		draft: '',

		loading: false,
		saving: false,

		fetchError: null,
		createError: null,
	})
	state.count = vanX.calc(() => Object.keys(state.todos).length)
	state.isEmpty = vanX.calc(() => !state.loading && !state.fetchError && state.count === 0)

	const transitions = {

		'todos/fetchStarted': s => {
			if (s.loading || s.saving) return false

			s.loading = true
			s.fetchError = null

			return true
		},

		'todos/fetchSucceeded': (s, items) => {
			s.loading = false
			vanX.replace(s.todos, items)
			s.nextId = items.reduce((max, todo) => Math.max(max, todo.id), 0) + 1
		},

		'todos/fetchFailed': (s, message) => {
			s.loading = false
			s.fetchError = message
		},

		'todo/draftChanged': (s, { text }) => s.draft = text,

		'todo/createStarted': (s, { text }) => {
			if (s.loading || s.saving) return false

			const draft = String(text ?? '').trim()
			if (!draft) {
				s.createError = 'Todo text cannot be empty.'
				return false
			}

			s.saving = true
			s.createError = null
			s.draft = draft

			return draft
		},

		'todo/createSucceeded': (s, { text }) => {
			s.saving = false
			s.draft = ''
			s.todos.push({ id: s.nextId++, text })
		},

		'todo/createFailed': (s, message) => {
			s.saving = false
			s.createError = message
		},

		'todo/remove': (s, { id }) => {
			vanX.replace(s.todos, todos => todos.filter(todo => todo.id !== id))
		},

	}

	const effects = {

		'todos/fetch': async (_payload, dispatch) => {
			if (!dispatch(['todos/fetchStarted'])) return

			try {
				const items = await fakeApi([
					{ id: 1, text: 'Learn VanJS' },
					{ id: 2, text: 'Build async dispatch' },
				],
					{ failRate: 0.3 }
				)

				dispatch(['todos/fetchSucceeded', items])
			} catch (error) {
				dispatch(['todos/fetchFailed', getErrorMessage(error)])
			}
		},

		'todo/create': async (payload, dispatch) => {
			const text = dispatch(['todo/createStarted', { text: payload?.text }])
			if (!text) return

			try {
				const saved = await fakeApi({ text }, { failRate: 0.3 })

				dispatch(['todo/createSucceeded', saved])
			} catch (error) {
				dispatch(['todo/createFailed', getErrorMessage(error)])
			}
		},

	}

	const { dispatch, on } = createRuntime({
		state,
		transitions,
		effects,
	})

	van.add(mount, View(state, on))

	dispatch(['todos/fetch'])

	return { state, dispatch }
}
