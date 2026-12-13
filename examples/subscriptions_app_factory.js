import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, h2, p, button, label, input } = van.tags

const init = () => vanX.reactive({
	clockOn: true,
	interval: 1000,
	ticks: 0,

	messagesOn: true,
	messages: 0,
})

const transitions = {
	'clock/tick': s => s.ticks++,

	'clock/toggle': s => s.clockOn = !s.clockOn,

	'clock/intervalChanged': (s, { value }) => s.interval = Number(value),

	'message/tick': s => s.messages++,

	'message/toggle': s => s.messagesOn = !s.messagesOn,
}

const subscriptions = (s, dispatch) => ({
	// Changing the interval changes the subscription key.
	// Subscription with an old interval is cleared.
	// Subscription with a new interval is started.
	[`clock:${s.interval}`]: s.clockOn
		? () => {
			const interval = vanX.raw(s).interval
			console.log('[subscription] Start clock:', interval)
			const id = setInterval(() => dispatch(['clock/tick']), interval)
			return () => {
				console.log('[subscription] Stop clock:', interval)
				clearInterval(id)
			}
		}
		: null,

	// Independent timer.
	'messages': s.messagesOn
		? () => {
			console.log('[subscription] Start messages')
			const id = setInterval(() => dispatch(['message/tick']), 2000)
			return () => {
				console.log('[subscription] Stop messages')
				clearInterval(id)
			}
		}
		: null,

	// Keyboard listener.
	'keyboard': () => {
		const handler = event => {
			if (event.ctrlKey && event.key === 'm') {
				dispatch(['message/toggle'])
			}
		}
		window.addEventListener('keydown', handler)
		return () => window.removeEventListener('keydown', handler)
	},
})

const View = (state, on) =>
	div(
		h2('Subscriptions'),

		p(() => `Clock: ${state.ticks}`),

		button(
			{ ...on('click', ['clock/toggle']) },
			() => state.clockOn ? 'Stop clock' : 'Start clock',
		),

		label('Interval: '),

		input({
			type: 'range',
			min: 250,
			max: 3000,
			step: 250,
			value: () => state.interval,
			...on('change', event => ['clock/intervalChanged', { value: event.target.value }]),
		}),

		p(() => `Interval: ${state.interval} ms`),

		p(() => `Messages: ${state.messages}`),

		button(
			{ ...on('click', ['message/toggle']) },
			() => state.messagesOn
				? 'Stop messages'
				: 'Start messages',
		),

		p('Ctrl + M also toggles messages.'),

		p('Open the console to observe subscription cleanup.'),
	)

export function createSubscriptionsApp(mount) {
	const state = init()
	const { dispatch, on, dispose } = createRuntime({
		state,
		transitions,
		subscriptions,
		lifecycleRoot: mount,
	})
	van.add(mount, View(state, on))
	return { state, dispatch, dispose }
}
