import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from './runtime.js'

const { div, input, ul, li, button, em, form, p, small } = van.tags

export function createSyncApp(mount) {
	const state = vanX.reactive({
		todos: [],
		nextId: 1,
	})

	state.count = vanX.calc(() => Object.keys(state.todos).length)
	state.isEmpty = vanX.calc(() => state.count === 0)

	const transitions = Object.freeze({
		'todo/add': (s, { text }) => {
			s.todos.push({ id: s.nextId++, text: text.trim() || 'Untitled' })
		},
		'todo/remove': (s, { id }) => {
			vanX.replace(s.todos, todos => todos.filter(todo => todo.id !== id))
		},
	})

	const { dispatch, on } = createRuntime({
		state,
		transitions,
	})

	const TodoItem = todo =>
		li(
			() => todo.val.text,
			button({ ...on('click', () => ['todo/remove', { id: todo.val.id }]) }, '✕'),
		)

	const View = () =>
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
				input({ name: 'text', placeholder: 'What needs doing?' }),
				button({ type: 'submit' }, 'Add'),
			),
			vanX.list(ul, state.todos, TodoItem),
			() => (state.isEmpty ? ul(li(em('Nothing to do'))) : ''),
			() => state.count > 0
				? p(small(() => `${state.count} item(s)`))
				: '',
		)

	van.add(mount, View())

	return { state, dispatch }
}