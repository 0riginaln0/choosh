// Inspired by https://github.com/taoensso/truss

let checksEnabled = true

export function setChecks(enabled) { checksEnabled = enabled }

/* Internal helpers */

function getType(value) {
	if (value === null) return 'null'
	if (Array.isArray(value)) return 'Array'
	if (typeof value === 'object') return value.constructor?.name || 'Object'
	return typeof value
}

function predicateName(predicate) {
	return predicate.checkName || predicate.name || 'anonymous predicate'
}

export function namedPredicate(predicate, name) {
	const named = value => predicate(value)
	named.checkName = name
	return named
}

function verifyPredicates(name, predicates) {
	if (predicates.length === 0) {
		throw new RangeError(`[${name}] Expected one or more predicate functions.`)
	}
	if (predicates.some(predicate => typeof predicate !== 'function')) {
		throw new TypeError(`[${name}] Predicate must be a function.`)
	}
}

function toSet(values, name) {
	if (values instanceof Set || Array.isArray(values)) {
		return new Set(values)
	}
	throw new TypeError(`[${name}] Expected a Set or an Array.`)
}

function verifyLength(n, name) {
	if (!Number.isInteger(n) || n < 0) {
		throw new RangeError(`[${name}] Expected a non-negative integer.`)
	}
}

function getKeys(value) {
	if (value instanceof Map) return new Set(value.keys())
	if (value !== null && typeof value === 'object') {
		return new Set(Reflect.ownKeys(value))
	}
	return null
}


/* Checks */

export class CheckError extends Error {
	constructor(value, predicate) {
		const expected = predicateName(predicate)
		super(
			`[Check] Expected value to satisfy ${expected}.\n` +
			`Received type: ${getType(value)}`
		)
		this.name = 'CheckError'
		this.actual = value
		this.predicate = predicate
	}
}

function runChecks(checks) {
	for (const check of checks) {
		if (!Array.isArray(check) || check.length < 2) {
			throw new TypeError('[ensure] Expected each check to be [value, ...predicates].')
		}
		const [value, ...predicates] = check
		for (const predicate of predicates) {
			if (typeof predicate !== 'function') {
				throw new TypeError('[ensure] Every predicate must be a function.')
			}
			if (!predicate(value)) {
				throw new CheckError(value, predicate)
			}
		}
	}
	return true
}

export function ensure(...checks) {
	return checksEnabled ? runChecks(checks) : true
}

export function ensureAlways(...checks) {
	return runChecks(checks)
}

export function validate(...checks) {
	const errors = []

	for (const check of checks) {
		if (!Array.isArray(check) || check.length < 2) {
			throw new TypeError('[validate] Expected each check to be [value, ...predicates].')
		}

		const [value, ...predicates] = check

		for (const predicate of predicates) {
			if (typeof predicate !== 'function') {
				throw new TypeError('[validate] Every predicate must be a function.')
			}

			if (!predicate(value)) {
				const expected = predicateName(predicate)

				errors.push({
					actual: value,
					predicate,
					message: `[Validate] Expected value to satisfy ${expected}.`
				})
			}
		}
	}

	return {
		ok: errors.length === 0,
		errors
	}
}


/* Composition */

export function or(...predicates) {
	verifyPredicates('or', predicates)
	return namedPredicate(
		value => predicates.some(predicate => predicate(value)),
		`or(${predicates.map(predicateName).join(', ')})`
	)
}

export function and(...predicates) {
	verifyPredicates('and', predicates)
	return namedPredicate(
		value => predicates.every(predicate => predicate(value)),
		`and(${predicates.map(predicateName).join(', ')})`
	)
}

export function not(predicate) {
	verifyPredicates('not', [predicate])
	return namedPredicate(
		value => !predicate(value),
		`not(${predicateName(predicate)})`
	)
}


/* Basic type predicates */

export const isUndefined = value => value === undefined
export const isNull = value => value === null;
export const isBoolean = value => typeof value === 'boolean'
export const isInteger = Number.isInteger
export const isPositiveNumber = value => isNumber(value) && value > 0
export const isNonNegativeNumber = value => isNumber(value) && value >= 0
export const isNumber = value => typeof value === 'number' && Number.isFinite(value)
export const isString = value => typeof value === 'string'
export const isArray = value => Array.isArray(value)
export const isFunction = value => typeof value === 'function'
export function isInstanceOf(Constructor) {
	if (typeof Constructor !== 'function') {
		throw new TypeError('[isInstanceOf] Expected a constructor.')
	}
	return namedPredicate(
		value => value instanceof Constructor,
		`isInstanceOf(${Constructor.name || 'anonymous'})`
	)
}
export const isObject = value =>
	value !== null &&
	typeof value === 'object' &&
	!Array.isArray(value)
export const isRecord = value =>
	isObject(value) &&
	(
		Object.getPrototypeOf(value) === Object.prototype ||
		Object.getPrototypeOf(value) === null
	)


/* Membership */

export function isOneOf(values) {
	const allowed = toSet(values, 'isOneOf')
	return namedPredicate(
		value => allowed.has(value),
		'isOneOf'
	)
}


/* Set comparisons */

export function setEquals(expected) {
	const values = toSet(expected, 'setEquals')
	return namedPredicate(
		actual =>
			actual instanceof Set &&
			actual.size === values.size &&
			[...actual].every(value => values.has(value)),
		'setEquals'
	)
}

export function isSubsetOf(superset) {
	const values = toSet(superset, 'isSubsetOf')
	return namedPredicate(
		actual =>
			actual instanceof Set &&
			[...actual].every(value => values.has(value)),
		'isSubsetOf'
	)
}

export function isSupersetOf(subset) {
	const values = toSet(subset, 'isSupersetOf')

	return namedPredicate(
		actual =>
			actual instanceof Set &&
			[...values].every(value => actual.has(value)),
		'isSupersetOf'
	)
}


/* Object and Map key comparisons */

function checkKeys(name, keys, setPredicate) {
	const check = setPredicate(toSet(keys, name))
	return namedPredicate(
		value => {
			const actual = getKeys(value)
			return actual !== null && check(actual)
		},
		name)
}

export const exactKeys = keys => checkKeys('exactKeys', keys, setEquals)
export const onlyKeys = keys => checkKeys('onlyKeys', keys, isSubsetOf)
export const hasKeys = keys => checkKeys('hasKeys', keys, isSupersetOf)

/* Non-nullish values at keys */

export function filledKeys(keys) {
	const required = toSet(keys, 'filledKeys')
	return namedPredicate(value => {
		if (value instanceof Map) {
			return [...required].every(k => value.get(k) != null)
		}
		if (isObject(value)) {
			return [...required].every(k => value[k] != null)
		}
		return false
	}, 'filledKeys')
}


/* Length predicates */

export function hasLength(n) {
	verifyLength(n, 'hasLength')
	return namedPredicate(
		value => value != null &&
			Number.isInteger(value.length) &&
			value.length === n,
		`hasLength(${n})`
	)
}

export function hasMinLength(n) {
	verifyLength(n, 'hasMinLength')
	return namedPredicate(
		value => value != null &&
			Number.isInteger(value.length) &&
			value.length >= n,
		`hasMinLength(${n})`
	)
}

export function hasMaxLength(n) {
	verifyLength(n, 'hasMaxLength')
	return namedPredicate(
		value => value != null &&
			Number.isInteger(value.length) &&
			value.length <= n,
		`hasMaxLength(${n})`
	)
}


/* Size predicates (Set / Map) */

export function hasSize(n) {
	verifyLength(n, 'hasSize')
	return namedPredicate(
		value => value != null &&
			Number.isInteger(value.size) &&
			value.size === n,
		`hasSize(${n})`
	)
}

export function hasMinSize(n) {
	verifyLength(n, 'hasMinSize')
	return namedPredicate(
		value => value != null &&
			Number.isInteger(value.size) &&
			value.size >= n,
		`hasMinSize(${n})`
	)
}

export function hasMaxSize(n) {
	verifyLength(n, 'hasMaxSize')
	return namedPredicate(
		value => value != null &&
			Number.isInteger(value.size) &&
			value.size <= n,
		`hasMaxSize(${n})`
	)
}


/* Preconfigured predicates */

export const hasAnyLength = hasMinLength(1)
export const hasAtLeastTwo = hasMinLength(2)
export const isNonEmptyArray = and(isArray, hasAnyLength)
export const isNonEmptyString = and(isString, hasAnyLength)


FILE: check.test.js

import { scope, assert, assertEqual, assertThrows } from './cutest.js'
import {
  setChecks, namedPredicate, CheckError,
  ensure, ensureAlways, validate,
  or, and, not,
  isString, isNumber, isInteger, isPositiveNumber,
  isNonEmptyString, isNonEmptyArray,
  isObject, isRecord, isInstanceOf,
  setEquals, isSubsetOf, isSupersetOf,
  exactKeys, onlyKeys, hasKeys,
  filledKeys,
  hasLength, hasMinLength, hasMaxLength, hasSize,
} from './check.js'

scope('Core Runners', ({ setup, test }) => {
  setup(() => ({
    isAdult: namedPredicate(v => isNumber(v) && v >= 18, 'isAdult')
  }))

  test('ensure returns true when predicates pass', () => {
    assertEqual(ensure(['hello', isString, hasMinLength(3)]), true)
  })

  test(
    'ensure throws TrussError with details on first failure',
    ({ isAdult }) => {
      const err = assertThrows(() => ensure([17, isAdult]), CheckError)
      assertEqual(err.actual, 17)
      assertEqual(err.predicate, isAdult)
      assert(err.message.includes('Expected value to satisfy isAdult'))
      assert(err.message.includes('Received type: number'))
    }
  )

  test('setChecks(false) turns ensure into a no-op, while ensureAlways still throws', () => {
    setChecks(false)
    try {
      assertEqual(ensure([123, isString]), true)
      assertThrows(() => ensureAlways([123, isString]), CheckError)
    } finally {
      setChecks(true)
    }
  })

  test('validate collects all errors without throwing', () => {
    const report = validate(['ok', isString], [123, isString], [null, isNumber])
    assertEqual(report.ok, false)
    assertEqual(report.errors.length, 2)
    assertEqual(report.errors[0].actual, 123)
    assertEqual(report.errors[1].actual, null)
  })
})

scope('Composition', ({ test }) => {
  test('or, and, not compose predicates and generate readable names', () => {
    const isId = or(isString, isNumber)
    const isEmptyOrWhitespace = v => v.trim() === ''
    const isNotBlank = and(isString, not(isEmptyOrWhitespace))

    assertEqual(isId.checkName, 'or(isString, isNumber)')
    assert(isId('INV-1'))
    assert(isId(42))
    assert(!isId([]))

    assert(isNotBlank('hello'))
    assert(!isNotBlank('   '))
  })
})

scope('Types & Instances', ({ test }) => {
  test('isNumber rejects NaN and Infinity', () => {
    assert(isNumber(42))
    assert(!isNumber(NaN))
    assert(!isNumber(Infinity))
    assert(isInteger(42))
    assert(!isInteger(42.5))
    assert(isPositiveNumber(1))
    assert(!isPositiveNumber(0))
  })

  test('isRecord accepts plain objects, while isObject accepts class instances too', () => {
    class Money { }
    const instance = new Money()
    const plain = { a: 1 }

    assert(isObject(plain))
    assert(isObject(instance))
    assert(!isObject(null))
    assert(!isObject([]))

    assert(isRecord(plain))
    assert(isRecord(Object.create(null)))
    assert(!isRecord(instance))
    assert(isInstanceOf(Money)(instance))
  })
})

scope('Collections & Keys', ({ setup, test }) => {
  setup(() => ({
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer 6679` },
    env: new Map([['API_URL', 'https://x'], ['DEBUG', '']]),
    perms: new Set(['read', 'write', 'admin']),
  }))

  test('set operations: setEquals, isSubsetOf, isSupersetOf', ({ perms }) => {
    assert(setEquals(['b', 'a'])(new Set(['a', 'b'])))
    assert(isSupersetOf(['read', 'write'])(perms))
    assert(isSubsetOf(perms)(new Set(['read'])))
    assert(!isSubsetOf(['read'])(perms))
  })

  test('key checks work identically on Objects and Maps', ({ headers, env }) => {
    assert(exactKeys(['Authorization', 'Content-Type'])(headers))
    assert(onlyKeys(['Authorization', 'Content-Type', 'extra'])(headers))
    assert(hasKeys(['Authorization'])(headers))
    assert(exactKeys(['API_URL', 'DEBUG'])(env))
  })

  test('filledKeys rejects null, undefined, and missing keys', () => {
    assert(filledKeys(['id'])({ id: 1, name: null }))
    assert(!filledKeys(['name'])({ id: 1, name: null }))
    assert(!filledKeys(['missing'])({ id: 1 }))
    assert(!filledKeys(['k'])(new Map([['k', undefined]])))
  })

  test('length and size predicates', ({ perms }) => {
    assert(hasLength(5)('hello'))
    assert(hasMaxLength(3)('abc'))
    assert(!hasMaxLength(3)('abcd'))
    assert(isNonEmptyString('a'))
    assert(!isNonEmptyArray([]))
    assert(hasSize(3)(perms))
  })
})

const FILE = import.meta.url.split('/').pop()
console.log(`[cutest/${FILE}]: All tests passed!`)
