import van from 'vanjs-core'

const { text } = van.tags

export function createHelloApp(mount) {
	van.add(mount, 'Hello')
}
