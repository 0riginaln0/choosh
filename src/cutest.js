// Port of [Cutest](https://github.com/djanowski/cutest)

class AssertionFailed extends Error {
  constructor(message) {
    super(message)
    this.name = 'AssertionFailed'
  }
}

function createRunner(parentState = null) {
  const state = {
    prepare: parentState ? [...parentState.prepare] : [],
    setup: parentState ? parentState.setup : null,
    only: null,
  }

  function prepare(fn) {
    if (fn) state.prepare.push(fn)
    return state.prepare
  }

  function setup(fn) {
    if (fn) state.setup = fn
    return state.setup
  }

  function scope(name, fn) {
    if (typeof name === 'function') {
      fn = name
      name = null
    }
    const child = createRunner(state)
    fn(child)
  }

  function test(name, fn) {
    if (typeof name === 'function') {
      fn = name
      name = '(anonymous)'
    }
    if (state.only && state.only !== name) return

    try {
      for (const prep of state.prepare) prep()
      const context = state.setup ? state.setup() : undefined
      fn(context)
    } catch (err) {
      console.error(`\n[Cutest] test failed: ${name}`)
      console.error(`${err.name}: ${err.message}`)
      const trace = err.stack?.split('\n').slice(1, 4).join('\n')
      if (trace) console.error(trace)
      if (typeof process !== 'undefined') process.exit(1)
      throw err
    }
  }

  return { prepare, setup, scope, test }
}

const root = createRunner()
export const { prepare, setup, scope, test } = root

export function assert(value, msg = `expression returned ${String(value)}`) {
  if (!value) throw new AssertionFailed(msg)
  writeDot()
}

export function assertEqual(actual, expected) {
  assert(
    actual === expected,
    `${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`
  )
}

export function assertThrows(fn, ExpectedError = Error) {
  let caught = null
  try {
    fn()
  } catch (err) {
    caught = err
  }
  assert(
    caught instanceof ExpectedError,
    `expected ${ExpectedError.name}, got ${caught ? caught.constructor.name : 'nothing'}`
  )
  return caught
}

function writeDot() {
  if (typeof process !== 'undefined' && process.stdout) {
    process.stdout.write('.')
  }
}