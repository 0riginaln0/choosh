import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { main, section, header, nav, div, span, button, textarea, iframe, style, label, select, option } = van.tags

const init = () => vanX.reactive({
	html: BASE_HTML,
	js: BASE_JS,
	css: BASE_CSS,
	activeTab: 'js',
	preview: makePreviewDocument(BASE_HTML, BASE_JS, BASE_CSS),
	status: 'Ready',
	browserWidth: 69,
	tabSize: 4,
})

const transitions = {
	'editor/change': (s, { field, value }) => {
		if (!['html', 'js', 'css'].includes(field)) return
		s[field] = value
		s.status = 'Edits not run'
	},

	'editor/tabSize': (s, size) => {
		const parsed = Number(size)
		if (Number.isFinite(parsed)) {
			s.tabSize = Math.max(1, Math.min(8, Math.round(parsed)))
		}
	},

	'tab/select': (s, tab) => {
		if (['html', 'js', 'css'].includes(tab)) {
			s.activeTab = tab
		}
	},

	'preview/run': s => {
		s.preview = makePreviewDocument(s.html, s.js, s.css)
		s.status = 'Preview updated'
	},

	'splitter/resize': (s, share) => {
		s.browserWidth = Math.max(20, Math.min(80, share))
	},
}

const isVertical = () => window.matchMedia('(max-width: 800px)').matches

const makeEditor = (s, on, field) => textarea(
	{
		class: 'code-editor',
		'aria-label': `${field.toUpperCase()} editor`,
		spellcheck: false,
		autocapitalize: 'off',
		autocomplete: 'off',
		autocorrect: 'off',
		wrap: 'off',

		...on('input', e => ['editor/change', { field, value: e.currentTarget.value }]),

		...on('keydown', e => {
			if (
				e.key === 'Tab' &&
				!e.shiftKey &&
				!e.ctrlKey &&
				!e.altKey &&
				!e.metaKey
			) {
				e.preventDefault()

				const editor = e.currentTarget
				const start = editor.selectionStart
				const end = editor.selectionEnd

				editor.value =
					editor.value.slice(0, start) +
					'\t' +
					editor.value.slice(end)

				editor.setSelectionRange(start + 1, start + 1)

				return ['editor/change', { field, value: editor.value }]
			}

			if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
				e.preventDefault()
				return ['preview/run']
			}

			return null
		}),
	},
	s[field],
)

const makeTab = (s, on, tab) => button(
	{
		type: 'button',
		role: 'tab',
		'aria-selected': () => String(s.activeTab === tab),
		...on('click', ['tab/select', tab]),
	},
	tab.toUpperCase(),
)

const makeBrowserPane = s => section(
	{ class: 'pane', 'aria-label': 'Browser view' },
	header(
		{ class: 'pane-header' },
		span('Browser'),
		span(() => s.status),
	),
	iframe({
		class: 'browser-frame',
		title: 'Live browser preview',
		srcdoc: () => s.preview,
		sandbox: 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox',
		referrerpolicy: 'no-referrer',
	}),
)

const makeSplitter = (s, on) => {
	// Dragging is temporary view interaction state.
	let isDragging = false

	return div({
		class: 'splitter',
		role: 'separator',
		'aria-label': 'Resize browser and editor',
		'aria-valuemin': 20,
		'aria-valuemax': 80,
		'aria-valuenow': () => Math.round(s.browserWidth),

		...on('pointerdown', event => {
			if (!event.isPrimary) return null

			event.preventDefault()
			isDragging = true
			event.currentTarget.setPointerCapture(event.pointerId)
			return null
		}),

		...on('pointermove', event => {
			if (!isDragging) return null

			const bounds = event.currentTarget.parentElement.getBoundingClientRect()
			const vertical = isVertical()

			const available = vertical
				? bounds.height - 24
				: bounds.width - 24

			if (available <= 0) return null

			const position = vertical
				? event.clientY - bounds.top - 8
				: event.clientX - bounds.left - 8

			return ['splitter/resize', (position / available) * 100]
		}),

		...on('pointerup', () => {
			isDragging = false
			return null
		}),

		...on('pointercancel', () => {
			isDragging = false
			return null
		}),
	})
}

const makeEditorTabs = (s, on) => nav(
	{ class: 'tabs', role: 'tablist', 'aria-label': 'Code language' },
	...['html', 'js', 'css'].map(tab => makeTab(s, on, tab)),
)

const makeTabSizeControl = (s, on) => label(
	{ class: 'tab-size-control' },
	span('Tab size'),
	select(
		{
			'aria-label': 'Tab size',
			value: () => String(s.tabSize),
			...on('change', e => ['editor/tabSize', e.currentTarget.value]),
		},
		...[1, 2, 3, 4, 5, 6, 7, 8].map(n =>
			option(
				{ value: String(n), selected: s.tabSize === n },
				String(n),
			)
		),
	),
)

const makeRunButton = on => button(
	{
		type: 'button',
		title: 'Run preview (Ctrl or Cmd + Enter)',
		...on('click', ['preview/run']),
	},
	'Run',
)

const makeEditorActions = (s, on) => div(
	{ class: 'editor-actions' },
	makeTabSizeControl(s, on),
	makeRunButton(on),
)

const makeEditorHeader = (s, on) => header(
	{ class: 'pane-header' },
	makeEditorTabs(s, on),
	makeEditorActions(s, on),
)

const makeEditorSurface = (s, on, field) => div(
	{
		class: 'editor-surface',
		role: 'tabpanel',
		style: () => s.activeTab === field
			? 'display:block'
			: 'display:none',
	},
	makeEditor(s, on, field),
)

const makeEditorBody = (s, on) => div(
	{ class: 'editor-body' },
	...['html', 'js', 'css'].map(field =>
		makeEditorSurface(s, on, field)
	),
)

const makeEditorPane = (s, on) => section(
	{ class: 'pane', 'aria-label': 'Code editor' },
	makeEditorHeader(s, on),
	makeEditorBody(s, on),
)

const View = (s, on) => main(
	{
		class: 'playground',
		style: () => `
			--browser-track: ${s.browserWidth}fr;
			--editor-track: ${100 - s.browserWidth}fr;
			--tab-size: ${s.tabSize};
		`,
	},
	makeBrowserPane(s),
	makeSplitter(s, on),
	makeEditorPane(s, on),
)

function makePreviewDocument(html, js, css) {
	let documentHTML = html.replace(
		/<script\b[^>]*\bsrc\s*=\s*["'][^"']*app\.js(?:[?#][^"']*)?["'][^>]*>\s*<\/script\s*>/gi,
		''
	)

	const safeCSS = css.replace(/<\/style/gi, '<\\/style')
	const styleTag = `
	<base target="_blank">
	<style id="choosh-playground-css">
		${safeCSS}
	</style>
	`

	if (/<\/head\s*>/i.test(documentHTML)) {
		documentHTML = documentHTML.replace(/<\/head\s*>/i, `${styleTag}</head>`)
	} else {
		documentHTML = styleTag + documentHTML
	}

	const safeJS = js.replace(/<\/script/gi, '<\\/script')
	const scriptTag = `\n<script type="module">\n${safeJS}\n</script>\n`

	if (/<\/body\s*>/i.test(documentHTML)) {
		documentHTML = documentHTML.replace(/<\/body\s*>/i, `${scriptTag}</body>`)
	} else {
		documentHTML += scriptTag
	}

	return documentHTML
}

export function createPlaygroundApp(mount) {
	const state = init()
	const runtime = createRuntime({
		state,
		transitions
	})
	const { dispatch, on, dispose } = runtime
	van.add(mount, style(shellCSS), View(state, on))
	return { state, dispatch, dispose }
}

const BASE_HTML = `<!DOCTYPE html>
<html lang="en">

<head>
	<meta charset="UTF-8">
	<title>Choosh</title>
	<script type="importmap">
	{
		"imports": {
			"vanjs-core": "/vendor/van.js",
			"vanjs-ext": "/vendor/van-x.js",
			"runtime": "/src/runtime.js",
			"router": "/src/router.js"
		}
	}
	</script>
	<style>
		:root {
			color-scheme: light dark;
		}
	</style>
	<link rel="modulepreload" href="/vendor/van.js" />
	<link rel="modulepreload" href="/vendor/van-x.js" />
	<link rel="modulepreload" href="/src/runtime.js" />
	<link rel="modulepreload" href="/src/router.js" />
</head>

<body>
	<script type="module" src="/app.js"></script>
</body>

</html>`

const BASE_JS = `import van from 'vanjs-core'

const { div, h1, h2, blockquote, p, ul, li, strong, code, em, kbd, a, br } = van.tags

const View = () =>
	div(
		h1("Choosh"),
		blockquote(
			p(
				strong("Pronunciation: "), code("/tʃuːʂ/"),
				" (rhymes with ", em("whoosh"), ", from Russian ", em("чушь"), " - ", em("\\"nonsense\\""), ")."
			),
			p(
				a({ href: "resources/choosh_pronunciation.wav" }, "Hear the pronunciation 🔊"),
			),
		),
		p(
			"The worst way to build web applications.",
		),
		ul(
			li(
				"Pragmatic state ownership",
				ul(
					li(
						"centralized when complex",
					),
					li(
						"local when contextual",
					),
				),
			),
			li(
				"Composable runtime for SPAs, widgets, and Web Components.",
			),
			li(
				"Reactive UI with direct DOM updates powered by ",
				a({ href: "https://github.com/vanjs-org/van/blob/main/src/van.js" },
					"VanJS",
				),
				" & ",
				a({ href: "https://github.com/vanjs-org/van/blob/main/x/src/van-x.js" },
					"VanX",
				),
				".",
			),
			li(
				"14.7 kB of raw JS.",
			),
		),

		p(
			"View the source code and documentation on ",
			a({ href: "https://github.com/0riginaln0/choosh" }, "GitHub"),
			"."
		),
		h2("Playground"),
		ul(
			li("Edit code in the ", code("HTML"), ", ", code("JS"), ", and ", code("CSS"), " tabs."),
			li("Click ", strong("Run"), " or press ", kbd("Ctrl"), " + ", kbd("Enter"), " to update this view."),
			li("Drag the splitter to resize the panes."),
		),
		p(
			"Take example code from ",
			a({ href: "https://github.com/0riginaln0/choosh/tree/main/examples" }, "here"),
			" (and check ",
			a({ href: "https://github.com/0riginaln0/choosh/blob/main/app.js" }, "app.js"),
			" where they are sorted from simplest to most complex).",
			br(),
			br(),
			"And don't forget to create the actual app ",
			code("createChosenApp(document.body)"),
		),
	)

export function createPlaygroundGreetingsApp(mount) {
	van.add(mount, View)
}

createPlaygroundGreetingsApp(document.body)`


const BASE_CSS = ''

const shellCSS = `
*,
*::before,
*::after {
	box-sizing: border-box;
}

html,
body {
	margin: 0;
}

.playground {
	display: grid;
	grid-template-columns:
		minmax(0, var(--browser-track))
		8px
		minmax(0, var(--editor-track));
	block-size: 100vh;
	block-size: 100dvh;
	padding: 8px;

	@media (max-width: 800px) {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows:
			minmax(0, var(--browser-track))
			8px
			minmax(0, var(--editor-track));
	}
}

.pane {
	display: flex;
	flex-direction: column;
	min-inline-size: 0;
	min-block-size: 0;
}

.pane-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	padding: 4px;
}

.editor-actions {
	display: flex;
	align-items: center;
	gap: 8px;
}

.tab-size-control {
	display: inline-flex;
	align-items: center;
	gap: 4px;
}

.browser-frame {
	flex: 1;
	inline-size: 100%;
	min-block-size: 0;
}

.splitter {
	position: relative;
	cursor: col-resize;
	touch-action: none;
	background: transparent;

	&::after {
		content: "";
		position: absolute;
		inset-block-start: 50%;
		inset-inline-start: 50%;
		translate: -50% -50%;
		inline-size: 3px;
		block-size: 32px;
		border-radius: 4px;
		background: currentColor;
		opacity: 0.35;
		transition: opacity 200ms ease;
	}

	&:hover::after {
		opacity: 0.8;
	}

	@media (max-width: 800px) {
		cursor: row-resize;
		inline-size: auto;
		block-size: 8px;

		&::after {
			inline-size: 32px;
			block-size: 3px;
		}
	}
}

.tabs {
	display: flex;
	gap: 4px;
}

.editor-body {
	display: flex;
	flex: 1;
	min-block-size: 0;
}

.editor-surface {
	flex: 1;
	min-inline-size: 0;
	min-block-size: 0;
}

.code-editor {
	display: block;
	inline-size: 100%;
	block-size: 100%;
	tab-size: var(--tab-size, 4);
}
`

createPlaygroundApp(document.body)
