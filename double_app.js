import { createSyncApp } from './examples/sync_app_factory.js'
import { createAsyncApp } from './examples/async_app_factory.js'

const syncMount = document.querySelector('#sync-app')
const asyncMount = document.querySelector('#async-app')

createSyncApp(syncMount)
createAsyncApp(asyncMount)
