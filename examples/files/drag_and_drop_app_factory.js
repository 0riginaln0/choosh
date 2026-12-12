import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, button, span } = van.tags

const init = () => vanX.reactive({
	hover: false,
	files: vanX.noreactive([]),
})

const transitions = {
	'dnd/dragEnter': s => {
		s.hover = true
	},
	'dnd/dragLeave': s => {
		s.hover = false
	},
	'dnd/gotFiles': (s, files) => {
		s.files = vanX.noreactive(files)
		s.hover = false
	},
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

const preventDefault = fn => event => (event.preventDefault(), fn(event))

const formatModel = state =>
	`{ files = [${state.files.map(f => `<${f.name}>`).join(',')}], hover = ${state.hover} }`

const View = (state, on) =>
	div(
		{
			style: () => `
				border: ${state.hover ? '6px dashed purple' : '6px dashed #ccc'};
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
			...on('dragenter', preventDefault(() => ['dnd/dragEnter'])),
			...on('dragover', preventDefault(() => ['dnd/dragEnter'])),
			...on('dragleave', preventDefault(() => ['dnd/dragLeave'])),
			...on('drop', preventDefault(event => {
				const files = [...(event.dataTransfer?.files ?? [])]
				return files.length ? ['dnd/gotFiles', files] : null
			})),
		},
		button({ ...on('click', ['dnd/pick']) }, 'Upload Images'),
		span({ style: 'color: #ccc' }, () => formatModel(state)),
	)

export function createDragAndDropApp(mount) {
	const state = init()
	const { dispatch, on } = createRuntime({
		state,
		transitions,
		commands,
	})
	van.add(mount, View(state, on))
	return { state, dispatch }
}
