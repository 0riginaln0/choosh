import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from './runtime.js'

const { div, input, ul, li, button, em, form, p, small } = van.tags

// -----------------------------------------------------------------------------
// Utilities
// -----------------------------------------------------------------------------

function getErrorMessage(error) {
	return error instanceof Error ? error.message : String(error)
}

// -----------------------------------------------------------------------------
// Fake API
// -----------------------------------------------------------------------------

const fakeApi = (data, shouldFail = false) =>
	new Promise((resolve, reject) =>
		setTimeout(
			() => (
				shouldFail
					? reject(new Error('Network error'))
					: resolve(data)
			),
			800,
		),
	)

export function createAsyncApp(mount) {
	// -----------------------------------------------------------------------------
	// Reactive state
	// -----------------------------------------------------------------------------

	const state = vanX.reactive({
		todos: [],
		nextId: 1,

		loading: false,
		saving: false,

		fetchError: null,
		createError: null,
	})

	// Derived state
	state.count = vanX.calc(() => Object.keys(state.todos).length)

	state.isEmpty = vanX.calc(() =>
		!state.loading &&
		!state.fetchError &&
		state.count === 0,
	)

	// -----------------------------------------------------------------------------
	// Synchronous transitions
	//
	// These are the ONLY handlers allowed to mutate application state.
	//
	// No API calls, awaits, timers or other asynchronous work.
	// -----------------------------------------------------------------------------

	const transitions = Object.freeze({

		// --- Fetch lifecycle ---

		'todos/fetchStarted': s => {
			// Enforce operation constraints at the state-transition boundary.
			if (s.loading || s.saving) return false

			s.loading = true
			s.fetchError = null

			return true
		},

		'todos/fetchSucceeded': (s, items) => {
			s.loading = false

			// Preserve the existing reactive collection reference.
			vanX.replace(s.todos, items)

			s.nextId = items.reduce(
				(max, todo) => Math.max(max, todo.id),
				0,
			) + 1
		},

		'todos/fetchFailed': (s, message) => {
			s.loading = false
			s.fetchError = message
		},

		// --- Create lifecycle ---

		'todo/createStarted': s => {
			// Enforce operation constraints at the state-transition boundary.
			if (s.loading || s.saving) return false

			s.saving = true
			s.createError = null

			return true
		},

		'todo/createSucceeded': (s, { text }) => {
			s.saving = false

			s.todos.push({
				id: s.nextId++,
				text,
			})
		},

		'todo/createFailed': (s, message) => {
			s.saving = false
			s.createError = message
		},

		// --- Todo operations ---

		'todo/remove': (s, { id }) => {
			vanX.replace(
				s.todos,
				todos => todos.filter(todo => todo.id !== id),
			)
		},
	})

	// -----------------------------------------------------------------------------
	// Asynchronous effects
	//
	// Effects receive ONLY:
	//   1. Their explicit payload.
	//   2. The dispatcher.
	//
	// Effects cannot read or mutate application state through their arguments.
	// They perform I/O and dispatch actions describing the results.
	// -----------------------------------------------------------------------------

	const effects = Object.freeze({

		// --- Fetch todos ---

		'todos/fetch': async (_payload, dispatch) => {

			// Ask the transition to start the operation.
			// It returns false if the operation cannot start.
			if (!dispatch(['todos/fetchStarted'])) return

			try {
				const items = await fakeApi([
					{ id: 1, text: 'Learn VanJS' },
					{ id: 2, text: 'Build async dispatch' },
				])

				dispatch(['todos/fetchSucceeded', items])

			} catch (error) {
				dispatch([
					'todos/fetchFailed',
					getErrorMessage(error),
				])
			}
		},

		// --- Create todo ---

		'todo/create': async (payload, dispatch) => {

			// Ask the transition to start the operation.
			if (!dispatch(['todo/createStarted'])) return

			try {
				const text = String(payload?.text ?? '').trim() || 'Untitled'

				const saved = await fakeApi({ text })

				dispatch(['todo/createSucceeded', saved])

			} catch (error) {
				dispatch([
					'todo/createFailed',
					getErrorMessage(error),
				])
			}
		},
	})

	const { dispatch, on } = createRuntime({
		state,
		transitions,
		effects,
	})

	// -----------------------------------------------------------------------------
	// Views
	// -----------------------------------------------------------------------------

	const TodoItem = todo =>
		li(
			() => todo.val.text,

			button(
				{
					...on('click', () => [
						'todo/remove',
						{ id: todo.val.id },
					]),
				},
				'✕',
			),
		)

	const View = () =>
		div(

			// --- Fetch error ---

			() => state.fetchError
				? p(
					{ style: 'color: red' },
					`Could not load todos: ${state.fetchError}`,
				)
				: '',

			// --- Create error ---

			() => state.createError
				? p(
					{ style: 'color: red' },
					`Could not create todo: ${state.createError}`,
				)
				: '',

			// --- Create form ---

			form(
				{
					class: 'row',

					...on('submit', event => {
						event.preventDefault()

						const formData = new FormData(event.target)
						const text = formData.get('text')

						event.target.reset()

						return [
							'todo/create',
							{ text },
						]
					}),
				},

				input({
					name: 'text',
					placeholder: 'What needs doing?',
					disabled: () => state.loading || state.saving,
				}),

				button(
					{
						type: 'submit',
						disabled: () => state.loading || state.saving,
					},
					() => (
						state.saving
							? 'Saving...'
							: state.loading
								? 'Loading...'
								: 'Add'
					),
				),
			),

			// --- Loading indicator ---

			() => state.loading
				? p(em('Loading todos...'))
				: '',

			// --- Empty state ---

			() => state.isEmpty
				? p(em('Nothing to do'))
				: '',

			// --- Todo list ---

			vanX.list(ul, state.todos, TodoItem),

			// --- Counter ---

			() => state.count > 0
				? p(small(() => `${state.count} item(s)`))
				: '',
		)

	// -----------------------------------------------------------------------------
	// Application bootstrap
	// -----------------------------------------------------------------------------

	van.add(mount, View())

	dispatch(['todos/fetch'])

	return { state, dispatch }
}