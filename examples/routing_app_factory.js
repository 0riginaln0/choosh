import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'
import { routeTree } from 'router'

const { div, h2, p, button, ul, li, input, label, span } = van.tags

const HomeView = (todos, on) =>
	div(
		h2('Home'),
		p(() => `You have ${todos.filter((t) => !t.done).length} remaining todos.`),
		button({ ...on('click', ['route/navigate', '/todos']) }, 'Go to Todos'),
	)

const AboutView = () =>
	div(
		h2('About'),
		p('Roda-style routing tree powered by VanJS.'),
	)

const TodoListView = (todos, on, status = 'all') => {
	const isHidden = (todo) => {
		if (status === 'active') return todo.done
		if (status === 'done') return !todo.done
		return false
	}

	return div(
		div(button({ ...on('click', ['route/navigate', '/']) }, 'Home' )),
		h2(`Todos (${status})`),
		div(
			button({ ...on('click', ['route/navigate', '/todos']) }, 'All'),
			button({ ...on('click', ['route/navigate', '/todos?status=active']) }, 'Active'),
			button({ ...on('click', ['route/navigate', '/todos?status=done']) }, 'Completed'),
		),
		vanX.list(ul, todos, (todo) =>
			li(
				{ hidden: () => isHidden(todo.val) },
				label(
					input({
						type: 'checkbox',
						checked: () => todo.val.done,
						...on('change', ['todos/toggle', todo.val.id]),
					}),
					span(
						{ style: () => todo.val.done ? 'text-decoration: line-through' : '' },
						` ${todo.val.title} `,
					),
				),
				button({ ...on('click', ['route/navigate', `/todos/${todo.val.id}`]) }, 'Details'),
			)
		),
	)
}

const TodoDetailView = (todo, on, tab = 'overview') =>
	div(
		h2(`Todo #${todo.id}: ${todo.title}`),
		div(
			button({ ...on('click', ['route/navigate', `/todos/${todo.id}`]) }, 'Overview'),
			button({ ...on('click', ['route/navigate', `/todos/${todo.id}?tab=comments`]) }, 'Comments'),
		),
		tab === 'comments'
			? p(`${todo.comments}`)
			: p(() => `Status: ${todo.done ? 'Completed' : 'Active'}`),
		button({ ...on('click', ['todos/toggle', todo.id]) }, 'Toggle Status'),
	)

const NotFoundView = () => h2('404 - Not found')

const Page = (state, on) => routeTree(
	state.url,
	(r) =>
		r.is('', () => HomeView(state.todos, on))
		||
		r.is('about', AboutView)
		||
		r.on('todos', () =>
			r.is('', { param: 'status' }, (status) => TodoListView(state.todos, on, status))
			||
			r.is('', () => TodoListView(state.todos, on))
			||
			r.integer((id) => {
				const index = vanX.raw(state.todos).findIndex((t) => t.id === id)
				if (index === -1) return NotFoundView()
				const todo = state.todos[index]

				return r.is('', { param: 'tab' }, (tab) => TodoDetailView(todo, on, tab))
					||
					r.is('', () => TodoDetailView(todo, on))
			})
		),
	NotFoundView
)

const View = (state, on) =>
	div(
		h2('Routing demo'),
		() => Page(state, on),
	)

export function createRoutingApp(mount) {
	const initialPath = /\.html$/.test(location.pathname) ? '/' : location.pathname

	const state = vanX.reactive({
		url: initialPath + location.search,
		todos: [
			{ id: 1, title: 'Learn Roda routing', comments: 'https://roda.jeremyevans.net/', done: true },
			{ id: 2, title: 'Build VanJS app', comments: "Just don't overreact", done: false },
			{ id: 3, title: 'Ship to production', comments: "...and wake up", done: false },
		],
	})

	const transitions = {
		'route/changed': (s, url) => s.url = url,
		'todos/toggle': (s, id) => {
			const todo = s.todos.find((t) => t.id === id)
			if (todo) todo.done = !todo.done
		},
	}

	const effects = {
		'route/navigate': (path, dispatch) => {
			if (path === location.pathname + location.search) return
			history.pushState(null, '', path)
			dispatch(['route/changed', path])
		},
	}

	const subscriptions = (_s, dispatch) => ({
		'popstate': () => {
			const listener = () => dispatch(['route/changed', location.pathname + location.search])
			window.addEventListener('popstate', listener)
			return () => window.removeEventListener('popstate', listener)
		},
	})

	const { dispatch, on } = createRuntime({
		state,
		transitions,
		effects,
		subscriptions,
	})

	van.add(mount, View(state, on))

	return { state, dispatch }
}