import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from './runtime.js'

const { div, input, ul, li, button, em, form, p, small } = van.tags

// Views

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
				class: 'row',
				...on('submit', event => {
					event.preventDefault()
					const formData = new FormData(event.target)
					const text = formData.get('text')
					event.target.reset()
					return ['todo/add', { text }]
				}),
			},
			input({
				name: 'text',
				placeholder: 'What needs doing?',
				required: true,
				pattern: ".*\\S.*",
				title:"This field can't contain only spaces."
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
	const state = vanX.reactive({
		todos: [],
		nextId: 1,
	})
	state.count = vanX.calc(() => Object.keys(state.todos).length)
	state.isEmpty = vanX.calc(() => state.count === 0)

	const transitions = Object.freeze({
		'todo/add': (s, { text }) => {
			s.todos.push({ id: s.nextId++, text: String(text ?? '').trim() })
		},
		'todo/remove': (s, { id }) => {
			vanX.replace(s.todos, todos => todos.filter(todo => todo.id !== id))
		},
	})


	const { dispatch, on } = createRuntime({
		state,
		transitions,
	})

	van.add(mount, View(state, on))

	return { state, dispatch }
}