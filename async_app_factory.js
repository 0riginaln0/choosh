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

// -----------------------------------------------------------------------------
// Views
// -----------------------------------------------------------------------------

const TodoItem = (todo, on) =>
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

const validationMessage = event => {
    const v = event.target.validity

    if (v.valueMissing)    return 'Please enter something to do.'
    if (v.patternMismatch) return 'Text cannot consist of spaces only.'

    return ''
}

const View = (state, on) =>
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
					return [
						'todo/create',
						{ text: state.draft },
					]
				}),
			},

			input({
				name: 'text',
				placeholder: 'What needs doing?',
				required: true,
				pattern: '.*\\S.*',
				disabled: () => state.loading || state.saving,
				value: () => state.draft,
				...on('invalid', event => event.target.setCustomValidity(validationMessage(event))),
				...on('input', event => {
					event.target.setCustomValidity('')
					return ['todo/draftChanged', { text: event.target.value }]
				}),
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

		vanX.list(ul, state.todos, todo => TodoItem(todo, on)),

		// --- Counter ---

		() => state.count > 0
			? p(small(() => `${state.count} item(s)`))
			: '',
	)

export function createAsyncApp(mount) {
	// -----------------------------------------------------------------------------
	// Reactive state
	// -----------------------------------------------------------------------------

	const state = vanX.reactive({
		todos: [],
		nextId: 1,
		draft: '',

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
		'todo/draftChanged': (s, { text }) => s.draft = text,

		'todo/createStarted': (s, { text }) => {
			// Enforce operation constraints at the state-transition boundary.
			if (s.loading || s.saving) return false

			s.saving = true
			s.createError = null

			s.draft = String(text ?? '').trim() || 'Untitled'

			return s.draft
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
				],
					{ failRate: 0.3 }
				)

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
			const text = dispatch(['todo/createStarted', { text: payload?.text }])
			if (!text) return

			try {
				const saved = await fakeApi({ text }, { failRate: 0.3 })

				dispatch(['todo/createSucceeded', saved])

			} catch (error) {
				dispatch(['todo/createFailed', getErrorMessage(error)])
			}
		},
	})

	const { dispatch, on } = createRuntime({
		state,
		transitions,
		effects,
	})

	// -----------------------------------------------------------------------------
	// Application bootstrap
	// -----------------------------------------------------------------------------

	van.add(mount, View(state, on))

	dispatch(['todos/fetch'])

	return { state, dispatch }
}