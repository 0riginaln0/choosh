import { createSyncApp } from './sync_app.js'
import { createAsyncApp } from './async_app.js'

const syncMount = document.querySelector('#sync-app')
const asyncMount = document.querySelector('#async-app')

createSyncApp(syncMount)
createAsyncApp(asyncMount)