import { createSyncApp } from './examples/sync_app_factory.js'
import { createAsyncApp } from './examples/async_app_factory.js'
import { createSubscriptionsApp } from './examples/subscriptions_app_factory.js'
import { createRoutingApp } from './examples/routing_app_factory.js'

const EXAMPLES = {
  routing: {
    label: 'Routing App',
    mount: (root) => createRoutingApp(root)
  },
  sync: {
    label: 'Sync App',
    mount: (root) => createSyncApp(root)
  },
  async: {
    label: 'Async App',
    mount: (root) => createAsyncApp(root)
  },
  subscriptions: {
    label: 'Subscriptions App',
    mount: (root) => createSubscriptionsApp(root)
  },
  multi: {
    label: 'Multi-Instance (Sync + Async)',
    mount: (root) => {
      const mountTo = (id, createApp) => {
        const el = Object.assign(document.createElement('div'), { id })
        root.append(el)
        return createApp(el)
      }
      mountTo('sync-app', createSyncApp)
      mountTo('async-app', createAsyncApp)
    }
  },
  mario: {
    label: 'Mario',
    href: '/italian_jumper.html'
  }
}

const params = new URLSearchParams(window.location.search)
const activeKey = EXAMPLES[params.get('example')] ? params.get('example') : 'routing'

const nav = document.createElement('nav')
Object.assign(nav.style, {
  display: 'flex',
  gap: '8px',
  padding: '10px 16px',
})

Object.entries(EXAMPLES).forEach(([key, { label, href }]) => {
  const link = document.createElement('a')
  link.textContent = label
  link.href = href || `/?example=${key}`
  Object.assign(link.style, {
    padding: '6px 12px',
    borderRadius: '4px',
    textDecoration: 'none',
  })
  nav.append(link)
})

const appRoot = document.createElement('div')
appRoot.id = 'app-root'
document.body.style.margin = '0'
document.body.append(nav, appRoot)

EXAMPLES[activeKey].mount(appRoot)
