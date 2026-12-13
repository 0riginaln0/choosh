import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, button, span, img } = van.tags

const init = () => vanX.reactive({
	previews: [],
})

const transitions = {
	'dnd/gotFiles': (s, urls) => vanX.replace(s.previews, urls)
}

const commands = {
	'dnd/pick': (_, dispatch) => {
		const input = document.createElement('input')
		input.type = 'file'
		input.accept = 'image/*'
		input.multiple = true

		input.onchange = () => {
			if (input.files?.length) dispatch(['dnd/readFiles', [...input.files]])
		}

		input.click()
	},

	'dnd/readFiles': async (files, dispatch) => {
		const images = [...(files ?? [])].filter(
			file => file.type.startsWith('image/')
		)

		if (!images.length) return

		const urls = await Promise.all(images.map(fileToUrl))
		dispatch(['dnd/gotFiles', urls])
	},
}

const fileToUrl = file => new Promise((resolve, reject) => {
	const reader = new FileReader()
	reader.onload = () => resolve(reader.result)
	reader.onerror = () => reject(reader.error)
	reader.readAsDataURL(file)
})

const formatModel = state =>
	`{ previews = ${state.previews.length} }`

const PreviewList = state =>
	vanX.list(
		div({
			style: 'display:flex; flex-direction:row; flex-wrap:wrap; gap:8px;',
		}),
		state.previews,
		url => img({
			src: () => url.val,
			style: 'width:60px; height:60px; object-fit:contain;',
		})
	)

const View = (state, on) => {
	// The drag depth does not relate to application state.
	// Therefore, keep it local.
	let dragDepth = 0
	const hover = van.state(false)

	return div(
		{
			style: () => `
				border: 6px dashed ${hover.val ? 'purple' : '#ccc'};
				border-radius: 20px;
				width: 480px;
				margin: 100px auto;
				padding: 24px;
				display: flex;
				flex-direction: column;
				align-items: center;
				gap: 12px;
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
				return ['dnd/readFiles', [...(event.dataTransfer?.files ?? [])]]
			}),
		},

		button({ ...on('click', ['dnd/pick']) }, 'Upload Images'),

		PreviewList(state),

		span(
			{ style: 'color:#aaa; font-size:12px;' },
			() => formatModel(state)
		),
	)
}

export function createImagePreviewsApp(mount) {
	const state = init()
	const { dispatch, on } = createRuntime({
		state,
		transitions,
		commands,
	})
	van.add(mount, View(state, on))
	return { state, dispatch }
}
