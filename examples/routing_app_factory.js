import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, h2, p, button } = van.tags

function routeTree(rawUrl, callback) {
	const url = new URL(rawUrl, location.origin)
	let remaining = url.pathname.replace(/^\/+|\/+$/g, '')
	const searchParams = url.searchParams

	function extractParams(opts) {
		if (!opts) return []
		const keys = opts.params ?? (opts.param ? [opts.param] : [])
		const values = []
		for (const key of keys) {
			const val = searchParams.get(key)
			if (val === null || val === '') return null // missing or empty fails match
			values.push(val)
		}
		return values
	}

	const r = {
		// r.is('items', fn) OR r.is('items', { param: 'category' }, (category) => ...)
		is(target, optsOrFn, maybeFn) {
			const fn = typeof optsOrFn === 'function' ? optsOrFn : maybeFn
			const opts = typeof optsOrFn === 'function' ? null : optsOrFn

			const clean = target.replace(/^\/+|\/+$/g, '')
			if (remaining !== clean) return

			const matchedParams = extractParams(opts)
			if (!matchedParams) return

			return fn(...matchedParams)
		},

		// r.on('todos', fn) OR r.on('todos', { param: 'tab' }, (tab) => ...)
		on(prefix, optsOrFn, maybeFn) {
			const fn = typeof optsOrFn === 'function' ? optsOrFn : maybeFn
			const opts = typeof optsOrFn === 'function' ? null : optsOrFn

			const clean = prefix.replace(/^\/+|\/+$/g, '')
			if (remaining !== clean && !remaining.startsWith(clean + '/')) return

			const matchedParams = extractParams(opts)
			if (!matchedParams) return

			const prev = remaining
			remaining = remaining.slice(clean.length).replace(/^\/+/, '')
			const res = fn(...matchedParams)
			remaining = prev
			return res
		},

		// Mirrors Roda's built-in Integer class matcher (r.on Integer)
		integer(fn) {
			const [head, ...tail] = remaining.split('/')
			if (head && /^\d+$/.test(head)) {
				const prev = remaining
				remaining = tail.join('/')
				const res = fn(Number(head))
				remaining = prev
				return res
			}
		},
	}

	return callback(r) ?? h2('404 - Not found')
}

const Page = (url) =>
	routeTree(url, (r) =>
		r.is('', () => h2('Home / Todo list'))
		||
		r.is('about', () => h2('About'))
		||
		r.is('items', { param: 'category' }, (category) =>
			div(
				h2('Items'),
				p(`Filtering items by category: ${category}`),
			)
		)
		||
		r.is('items', () =>
			div(
				h2('Items'),
				p('Showing all items'),
			)
		)
		||
		r.on('todos', () =>
			r.is('', () => h2('Todo list'))
			||
			r.integer((id) =>
				r.is('', { param: 'tab' }, (tab) =>
					div(
						h2(`Todo #${id}`),
						p(`Active tab: ${tab}`),
					)
				)
				||
				r.is('', () =>
					div(
						h2(`Todo #${id}`),
						p('Todo detail page (overview)'),
					)
				)
			)
		)
	)

const View = (state, on) =>
	div(
		h2('Routing demo'),
		button({ ...on('click', ['route/navigate', '/items']) }, 'All Items'),
		button({ ...on('click', ['route/navigate', '/items?category=books']) }, 'Books'),
		button({ ...on('click', ['route/navigate', '/todos']) }, 'Todos'),
		button({ ...on('click', ['route/navigate', '/todos/42']) }, 'Todo 42'),
		button({ ...on('click', ['route/navigate', '/todos/42?tab=comments']) }, 'Todo 42 (Comments)'),
		button({ ...on('click', ['route/navigate', '/about']) }, 'About'),
		button({ ...on('click', ['route/navigate', '/unknown']) }, 'Unknown'),
		p(() => `URL: ${state.url}`),
		() => Page(state.url),
	)

export function createRoutingApp(mount) {
	const state = vanX.reactive({
		url: location.pathname + location.search,
	})

	const transitions = {
		'route/changed': (s, url) => s.url = url,
	}

	const effects = {
		'route/navigate': (path, dispatch) => {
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
