import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, input, ul, li, button, em, form, p, small } = van.tags

const init = () => {
	const state = vanX.reactive({
		todos: [],
		nextId: 1,
		draft: '',
	})
	state.count = vanX.calc(() => Object.keys(state.todos).length)
	state.isEmpty = vanX.calc(() => state.count === 0)
	return state
}

const transitions = {
	'todo/draftChanged': (s, { text }) => s.draft = text,

	'todo/add': (s, { text }) => {
		s.todos.push({ id: s.nextId++, text: String(text ?? '').trim() })
		s.draft = ''
	},

	'todo/remove': (s, { id }) => {
		vanX.replace(s.todos, todos => todos.filter(todo => todo.id !== id))
	},
}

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
		form(
			{
				...on('submit', event => {
					event.preventDefault()
					return ['todo/add', { text: state.draft }]
				}),
			},
			input({
				name: 'text',
				placeholder: 'What needs doing?',
				required: true,
				pattern: ".*\\S.*",
				title: "This field can't contain only spaces.",
				value: () => state.draft,
				...on('input', event => ['todo/draftChanged', { text: event.target.value }]),
			}),
			button({ type: 'submit' }, 'Add'),
		),
		vanX.list(ul, state.todos, todo => TodoItem(todo, on)),
		() => (state.isEmpty ? p(em('Nothing to do')) : ''),
		() => state.count > 0
			? p(small(() => `${state.count} item(s)`))
			: '',
	)

export function createSyncApp(mount) {
	const state = init()
	const { dispatch, on } = createRuntime({
		state,
		transitions,
	})
	van.add(mount, View(state, on))
	return { state, dispatch }
}
