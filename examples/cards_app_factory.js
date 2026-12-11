
import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, button } = van.tags


const init = () =>
	vanX.reactive({
		card: cards[2],
	})

const cards = [
	{ name: 'Ace',   face: '🂡' },
	{ name: 'Two',   face: '🂢' },
	{ name: 'Three', face: '🂣' },
	{ name: 'Four',  face: '🂤' },
	{ name: 'Five',  face: '🂥' },
	{ name: 'Six',   face: '🂦' },
	{ name: 'Seven', face: '🂧' },
	{ name: 'Eight', face: '🂨' },
	{ name: 'Nine',  face: '🂩' },
	{ name: 'Ten',   face: '🂪' },
	{ name: 'Jack',  face: '🂫' },
	{ name: 'Queen', face: '🂭' },
	{ name: 'King',  face: '🂮' },
]

const cardGenerator = () =>
	cards[Math.floor(Math.random() * cards.length)]

// TRANSITIONS

const transitions = {
	'card/draw': (s) => s.card = cardGenerator(),
}

// VIEW

const view = (state, on) =>
	div(
		button({ ...on('click', ['card/draw']) }, 'Draw'),
		div({ style: 'font-size: 12em' }, () => state.card.face)
	)

// APP

export function createCardsApp(mount) {
	const state = init()

	const { dispatch, on } = createRuntime({
		state,
		transitions,
	})

	van.add(mount, view(state, on))

	return { state, dispatch }
}
