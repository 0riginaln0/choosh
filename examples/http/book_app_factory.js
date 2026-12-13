import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, pre } = van.tags

const init = () => vanX.reactive({
	status: 'loading',
	fullText: null,
})

const transitions = {
	'book/fetchStarted': (s) => {
		s.status = 'loading'
		s.fullText = null
	},

	'book/fetchSucceeded': (s, fullText) => {
		s.status = 'success'
		s.fullText = fullText
	},

	'book/fetchFailed': (s) => {
		s.status = 'failure'
	}
}

const commands = {
	'book/fetch': async (_payload, dispatch) => {
		dispatch(['book/fetchStarted'])

		try {
			const response = await fetch(
				'https://raw.githubusercontent.com/mmcky/nyu-econ-370/refs/heads/master/notebooks/data/book-war-and-peace.txt'
			)

			if (!response.ok) throw new Error(response.status.toString())

			dispatch(['book/fetchSucceeded', await response.text()])
		} catch (error) {
			dispatch(['book/fetchFailed'])
		}
	},
}

const View = (state) =>
	div(() => {
		switch (state.status) {
			case 'loading':
				return 'Loading...'

			case 'success':
				return pre(state.fullText)

			case 'failure':
				return 'I was unable to load your book.'
		}
	})

export function createBookApp(mount) {
	const state = init()
	const { dispatch } = createRuntime({
		state,
		transitions,
		commands,
	})
	van.add(mount, View(state))
	// Dispatch the 'book/fetch' event right after the app creatrion
	dispatch(['book/fetch'])
	return { state, dispatch }
}
