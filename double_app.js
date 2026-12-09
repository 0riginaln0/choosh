import { createSyncApp } from './sync_app_factory.js'
import { createAsyncApp } from './async_app_factory.js'

const syncMount = document.querySelector('#sync-app')
const asyncMount = document.querySelector('#async-app')

createSyncApp(syncMount)
createAsyncApp(asyncMount)