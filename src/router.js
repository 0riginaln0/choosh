export function routeTree(rawUrl, callback, fallback = () => null) {
	const url = new URL(rawUrl, 'https://router.invalid/')
	let remaining = url.pathname.replace(/^\/+|\/+$/g, '')
	const searchParams = url.searchParams

	function extractParams(opts) {
		if (!opts) return []
		const keys = opts.params ?? (opts.param ? [opts.param] : [])
		const values = []
		for (const key of keys) {
			const val = searchParams.get(key)
			if (val === null || val === '') return null
			values.push(val)
		}
		return values
	}

	const r = {
		is(target, optsOrFn, maybeFn) {
			const fn = typeof optsOrFn === 'function' ? optsOrFn : maybeFn
			const opts = typeof optsOrFn === 'function' ? null : optsOrFn

			const clean = target.replace(/^\/+|\/+$/g, '')
			if (remaining !== clean) return

			const matchedParams = extractParams(opts)
			if (!matchedParams) return

			return fn(...matchedParams)
		},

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

	return callback(r) ?? fallback()
}

export function createRouter({ stateKey = 'url', prefix = 'route' } = {}) {
	const isSrcdoc = location.href === 'about:srcdoc' || location.href.startsWith('about:srcdoc#')
	const readUrl = () => isSrcdoc
		? location.hash.slice(1) || '/'
		: location.pathname + location.search
	const initialPath = /\.html$/.test(location.pathname) && !isSrcdoc
		? '/'
		: readUrl()
	const writeUrl = (path, replace = false) => {
		if (isSrcdoc) {
			const hash = `#${path}`
			if (replace) {
				location.replace(hash)
			} else {
				location.hash = hash
			}
		} else {
			if (replace) {
				history.replaceState(null, '', path)
			} else {
				history.pushState(null, '', path)
			}
		}
	}
	const changedEvent = `${prefix}/changed`
	const navigateEvent = `${prefix}/navigate`
	const replaceEvent = `${prefix}/replace`
	return {
		initialUrl: initialPath,

		transitions: {
			[changedEvent]: (s, url) => (s[stateKey] = url),
		},

		commands: {
			[navigateEvent]: (path, dispatch) => {
				if (path === readUrl()) return

				if (isSrcdoc) {
					location.hash = `#${path}`
					return
				}

				writeUrl(path)
				dispatch([changedEvent, path])
			},

			[replaceEvent]: (path, dispatch) => {
				if (path === readUrl()) return

				if (isSrcdoc) {
					location.replace(`#${path}`)
					return
				}

				writeUrl(path, true)
				dispatch([changedEvent, path])
			},
		},


		subscriptions: (_s, dispatch) => {
			const listener = () => dispatch([changedEvent, readUrl()])

			return {
				popstate: () => {
					window.addEventListener('popstate', listener)
					return () => window.removeEventListener('popstate', listener)
				},

				hashchange: () => {
					if (!isSrcdoc) return

					window.addEventListener('hashchange', listener)
					return () => window.removeEventListener('hashchange', listener)
				},
			}
		},
	}
}
