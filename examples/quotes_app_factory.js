
import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, h2, button, blockquote, p, cite } = van.tags

// MODEL

const init = () => vanX.reactive({
	status: 'loading',
	quote: null,
})

// UPDATE

const transitions = {
	'quote/fetchStarted': s => {
		s.status = 'loading'
		s.quote = null
	},

	'quote/fetchSucceeded': (s, quote) => {
		s.status = 'success'
		s.quote = quote
	},

	'quote/fetchFailed': s => {
		s.status = 'failure'
	},
}

// EFFECTS

const decodeQuote = data => {
	if (
		typeof data?.quote !== 'string' ||
		typeof data?.source !== 'string' ||
		typeof data?.author !== 'string' ||
		!Number.isInteger(data?.year)
	) {
		throw new Error('Invalid quote data')
	}

	return {
		quote: data.quote,
		source: data.source,
		author: data.author,
		year: data.year,
	}
}

const effects = {
	'quote/fetch': async (_, dispatch) => {
		dispatch(['quote/fetchStarted'])

		try {
			const response = await fetch(
				'https://elm-lang.org/api/random-quotes'
			)

			if (!response.ok) throw new Error(response.status)

			const quote = decodeQuote(await response.json())

			dispatch(['quote/fetchSucceeded', quote])
		} catch {
			dispatch(['quote/fetchFailed'])
		}
	},
}

// VIEW

const viewQuote = (state, on) => () => {
	switch (state.status) {
		case 'failure':
			return div(
				'I could not load a random quote for some reason. ',
				button({ ...on('click', ['quote/fetch']) }, 'Try Again!')
			)

		case 'loading':
			return 'Loading...'

		case 'success':
			return div(
				button(
					{
						style: 'display: block',
						...on('click', ['quote/fetch']),
					},
					'More Please!'
				),

				blockquote(state.quote.quote),

				p(
					{
						style: 'text-align: right',
					},
					'— ',
					cite(state.quote.source),
					` by ${state.quote.author} (${state.quote.year})`
				)
			)
	}
}


const view = (state, on) =>
	div(
		h2('Random Quotes'),
		viewQuote(state, on)
	)

// APP

export function createQuotesApp(mount) {
	const state = init()
	const { dispatch, on } = createRuntime({
		state,
		transitions,
		effects,
	})

	van.add(mount, view(state, on))
	dispatch(['quote/fetch'])

	return { state, dispatch }
}
