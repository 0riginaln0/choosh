import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, button, span } = van.tags

const init = () => vanX.reactive({
	files: vanX.noreactive([]),
})

const transitions = {
	'dnd/gotFiles': (s, files) => s.files = vanX.noreactive(files)
}

const commands = {
	'dnd/pick': (_, dispatch) => {
		const input = document.createElement('input')
		input.type = 'file'
		input.accept = 'image/*'
		input.multiple = true

		input.onchange = () => {
			if (input.files?.length) dispatch(['dnd/gotFiles', [...input.files]])
		}

		input.click()
	},
}

const formatModel = state =>
	`{ files = [${state.files.map(f => `<${f.name}>`).join(',')}] }`

const View = (state, on) => {
	// The drag depth does not relate to application state.
	// Therefore, keep it local.
	let dragDepth = 0
	const hover = van.state(false)

	return div({
		style: () => `
			border: 6px dashed ${hover.val ? 'purple' : '#ccc'};
			border-radius: 20px;
			width: 480px;
			height: 100px;
			margin: 100px auto;
			padding: 20px;
			display: flex;
			flex-direction: column;
			justify-content: center;
			align-items: center;
		`,

		ondragenter: event => {
			event.preventDefault()
			if (++dragDepth === 1) hover.val = true
		},

		ondragover: event => event.preventDefault(),

		ondragleave: event => {
			event.preventDefault()
			if (dragDepth > 0 && --dragDepth === 0) hover.val = false
		},

		// use `on` helper only when you want the event tuple [type, payload] to be dispatched
		...on('drop', event => {
			event.preventDefault()
			dragDepth = 0
			hover.val = false
			const files = [...(event.dataTransfer?.files ?? [])]
			if (files.length)
				return ['dnd/gotFiles', files]
		}),
	},

		button({ ...on('click', ['dnd/pick']) }, 'Upload Images'),

		span({ style: 'color: #ccc' }, () => formatModel(state)),
	)
}

export function createDragAndDropApp(mount) {
	const state = init()
	const { dispatch, on, dispose } = createRuntime({
		state,
		transitions,
		commands,
	})
	van.add(mount, View(state, on))
	return { state, dispatch, dispose }
}
