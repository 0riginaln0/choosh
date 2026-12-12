
import van from 'vanjs-core'
import * as vanX from 'vanjs-ext'
import { createRuntime } from 'runtime'

const { div, button, span, img } = van.tags

const init = () => vanX.reactive({
  hover: false,
  dragDepth: 0,
  previews: [],
})


const transitions = {
  'dnd/dragEnter': s => {
    s.dragDepth++
    s.hover = true
  },

  'dnd/dragLeave': s => {
    s.dragDepth = Math.max(0, s.dragDepth - 1)
    s.hover = s.dragDepth > 0
  },

  'dnd/dragReset': s => {
    s.dragDepth = 0
    s.hover = false
  },

  'dnd/gotFiles': (s, urls) => {
    vanX.replace(s.previews, urls)
    s.dragDepth = 0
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
      dispatch(['dnd/readFiles', [...(input.files ?? [])]])
    }

    input.click()
  },

  'dnd/readFiles': async (files, dispatch) => {
    dispatch(['dnd/dragReset'])

    const images = (files ?? []).filter(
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

const preventDefault = fn => event => {
  event.preventDefault()
  return fn(event)
}

const formatModel = state =>
  `{ previews = ${state.previews.length}, hover = ${state.hover}, dragDepth = ${state.dragDepth} }`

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

const View = (state, on) =>
  div(
    {
      style: () => `
        border: 6px dashed ${state.hover ? 'purple' : '#ccc'};
        border-radius: 20px;
        width: 480px;
        margin: 100px auto;
        padding: 24px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      `,

      ...on('dragenter', preventDefault(() => ['dnd/dragEnter'])),

      ...on('dragover', (e) => e.preventDefault()),

      ...on('dragleave', preventDefault(() => ['dnd/dragLeave'])),

      ...on('drop', preventDefault(e => ['dnd/readFiles', [...(e.dataTransfer?.files ?? [])],
      ])),
    },

    button({ ...on('click', ['dnd/pick']) }, 'Upload Images'),

    PreviewList(state),

    span(
      { style: 'color:#aaa; font-size:12px;' },
      () => formatModel(state)
    ),
  )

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
