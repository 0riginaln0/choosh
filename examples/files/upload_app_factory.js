import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, input } = van.tags

const init = () => vanX.reactive({
	files: [],
})

const transitions = {
	'files/selected': (s, files) => {
		s.files = vanX.noreactive(files)
	},
}

const formatFiles = files =>
	`[${files.map(f => `<${f.name}>`).join(',')}]`

const View = (state, on) =>
	div(
		input({
			type: 'file',
			multiple: true,
			...on('change', event => ['files/selected', [...event.target.files]]),
		}),
		div(() => formatFiles(state.files)),
	)

export function createFileUploadApp(mount) {
	const state = init()
	const { dispatch, on } = createRuntime({
		state,
		transitions,
	})
	van.add(mount, View(state, on))
	return { state, dispatch }
}
