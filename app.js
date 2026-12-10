// import { createSubscriptionsApp } from './examples/subscriptions_app_factory.js'
// createSubscriptionsApp(document.body)


// import { createSyncApp } from './examples/sync_app_factory.js'
// createSyncApp(document.body)


// import { createAsyncApp } from './examples/async_app_factory.js'
// createAsyncApp(document.body)


// import { createSyncApp } from './examples/sync_app_factory.js'
// import { createAsyncApp } from './examples/async_app_factory.js'
// const mountTo = (id, createApp) => {
//   const el = Object.assign(document.createElement('div'), { id })
//   document.body.append(el)
//   return createApp(el)
// }
// mountTo('sync-app', createSyncApp)
// mountTo('async-app', createAsyncApp)


import { createRoutingApp } from "./examples/routing_app_factory.js"
createRoutingApp(document.body)
