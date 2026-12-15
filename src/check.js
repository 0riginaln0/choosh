
// Inspired by https://github.com/taoensso/truss

let checksEnabled = true

export function setChecks(enabled) { checksEnabled = enabled }


/* Internal helpers */

function predicateName(predicate) {
	return predicate.checkName || predicate.name || 'anonymous predicate'
}

function attachName(predicate, name) {
	predicate.checkName = name
	return predicate
}

export function namedPredicate(predicate, name) {
	verifyPredicate('namedPredicate', predicate)
	return attachName(value => predicate(value), name)
}

function verifyPredicates(name, predicates) {
	if (predicates.length === 0) {
		throw new RangeError(`[${name}] Expected one or more predicate functions.`)
	}
	if (predicates.some(predicate => typeof predicate !== 'function')) {
		throw new TypeError(`[${name}] Predicate must be a function.`)
	}
}

function verifyPredicate(name, predicate) {
	if (typeof predicate !== 'function') {
		throw new TypeError(`[${name}] Predicate must be a function.`)
	}
}

function toSet(values, name) {
	if (values instanceof Set || Array.isArray(values)) return new Set(values)
	throw new TypeError(`[${name}] Expected a Set or an Array.`)
}

function toArray(values, name) {
	if (Array.isArray(values)) return values.slice()
	if (values instanceof Set) return [...values]
	throw new TypeError(`[${name}] Expected a Set or an Array.`)
}

function verifyLength(n, name) {
	if (!Number.isInteger(n) || n < 0) {
		throw new RangeError(`[${name}] Expected a non-negative integer.`)
	}
}

function memoizeLength(name, factory) {
	const cache = new Map()
	return n => {
		verifyLength(n, name)
		let fn = cache.get(n)
		if (fn === undefined) {
			fn = attachName(factory(n), `${name}(${n})`)
			cache.set(n, fn)
		}
		return fn
	}
}


/* Checks */

export class CheckError extends Error {
	constructor(value, predicate) {
		const expected = predicateName(predicate)
		super(`[Check] Expected value to satisfy ${expected}.`)
		this.name = 'CheckError'
		this.actual = value
		this.predicate = predicate
	}
}

function validateTuple(check, caller) {
	if (!Array.isArray(check) || check.length < 2) {
		throw new TypeError(`[${caller}] Expected each check to be [value, ...predicates].`)
	}
	for (let i = 1; i < check.length; i++) {
		if (typeof check[i] !== 'function') {
			throw new TypeError(`[${caller}] Every predicate must be a function.`)
		}
	}
}

function runChecks(checks) {
	for (const check of checks) {
		validateTuple(check, 'ensure')
		const value = check[0]

		for (let i = 1; i < check.length; i++) {
			const predicate = check[i]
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
		validateTuple(check, 'validate')
		const value = check[0]

		for (let i = 1; i < check.length; i++) {
			const predicate = check[i]
			if (!predicate(value)) {
				errors.push({
					actual: value,
					predicate,
					message: `[Validate] Expected value to satisfy ${predicateName(predicate)}.`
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
	const fns = predicates.slice()
	return attachName(
		value => {
			for (const fn of fns) {
				if (fn(value)) return true
			}
			return false
		},
		`or(${fns.map(predicateName).join(', ')})`
	)
}

export function and(...predicates) {
	verifyPredicates('and', predicates)
	const fns = predicates.slice()
	return attachName(
		value => {
			for (const fn of fns) {
				if (!fn(value)) return false
			}
			return true
		},
		`and(${fns.map(predicateName).join(', ')})`
	)
}

export function not(predicate) {
	verifyPredicate('not', predicate)
	return attachName(
		value => !predicate(value),
		`not(${predicateName(predicate)})`
	)
}


/* Basic type predicates */

export const isElement = value => typeof Element !== 'undefined' && value instanceof Element
export const isUndefined = value => value === undefined
export const isNull = value => value === null
export const isBoolean = value => typeof value === 'boolean'
export const isInteger = Number.isInteger
export const isNumber = value => typeof value === 'number' && Number.isFinite(value)
export const isPositiveNumber = value => isNumber(value) && value > 0
export const isNonNegativeNumber = value => isNumber(value) && value >= 0
export const isString = value => typeof value === 'string'
export const isArray = Array.isArray
export const isFunction = value => typeof value === 'function'
export const isObject = value =>
	value !== null &&
	typeof value === 'object' &&
	!Array.isArray(value)
export const isRecord = value => {
	if (!isObject(value)) return false
	const proto = Object.getPrototypeOf(value)
	return proto === null || proto === Object.prototype
}

export function isInstanceOf(Constructor) {
	if (typeof Constructor !== 'function') {
		throw new TypeError('[isInstanceOf] Expected a constructor.')
	}
	return attachName(
		value => value instanceof Constructor,
		`isInstanceOf(${Constructor.name || 'anonymous'})`
	)
}


/* Membership */

export function isOneOf(values) {
	const allowed = toSet(values, 'isOneOf')
	return attachName(
		value => allowed.has(value),
		'isOneOf'
	)
}


/* Set comparisons */

export function isEqualSet(expected) {
	const values = toSet(expected, 'isEqualSet')
	return attachName(
		actual => {
			if (!(actual instanceof Set) || actual.size !== values.size) return false
			for (const item of actual) {
				if (!values.has(item)) return false
			}
			return true
		},
		'isEqualSet'
	)
}

export function isSubsetOf(superset) {
	const values = toSet(superset, 'isSubsetOf')
	return attachName(
		actual => {
			if (!(actual instanceof Set) || actual.size > values.size) return false
			for (const item of actual) {
				if (!values.has(item)) return false
			}
			return true
		},
		'isSubsetOf'
	)
}

export function isSupersetOf(subset) {
	const required = toArray(subset, 'isSupersetOf')
	return attachName(
		actual => {
			if (!(actual instanceof Set) || actual.size < required.length) return false
			for (const key of required) {
				if (!actual.has(key)) return false
			}
			return true
		},
		'isSupersetOf'
	)
}


/* Object and Map key comparisons */

export function exactKeys(keys) {
	const allowed = toSet(keys, 'exactKeys')
	return attachName(value => {
		if (value instanceof Map) {
			if (value.size !== allowed.size) return false
			for (const k of value.keys()) {
				if (!allowed.has(k)) return false
			}
			return true
		}
		if (isObject(value)) {
			const actualKeys = Object.keys(value)
			if (actualKeys.length !== allowed.size) return false
			for (const key of actualKeys) {
				if (!allowed.has(key)) return false
			}
			return true
		}
		return false
	}, 'exactKeys')
}

export function allowedKeys(keys) {
	const allowed = toSet(keys, 'allowedKeys')
	return attachName(value => {
		if (value instanceof Map) {
			if (value.size > allowed.size) return false
			for (const k of value.keys()) {
				if (!allowed.has(k)) return false
			}
			return true
		}
		if (isObject(value)) {
			const actualKeys = Object.keys(value)
			if (actualKeys.length > allowed.size) return false
			for (const key of actualKeys) {
				if (!allowed.has(key)) return false
			}
			return true
		}
		return false
	}, 'allowedKeys')
}

export function hasKeys(keys) {
	const required = toArray(keys, 'hasKeys')
	return attachName(value => {
		if (value instanceof Map) {
			if (value.size < required.length) return false
			for (const key of required) {
				if (!value.has(key)) return false
			}
			return true
		}
		if (isObject(value)) {
			for (const key of required) {
				if (!Object.hasOwn(value, key)) return false
			}
			return true
		}
		return false
	}, 'hasKeys')
}


/* Non-nullish values at keys */

export function filledKeys(keys) {
	const required = toArray(keys, 'filledKeys')
	return attachName(value => {
		if (value instanceof Map) {
			if (value.size < required.length) return false
			for (const key of required) {
				if (value.get(key) == null) return false
			}
			return true
		}
		if (isObject(value)) {
			for (const key of required) {
				if (!Object.hasOwn(value, key) || value[key] == null) {
					return false
				}
			}
			return true
		}
		return false
	}, 'filledKeys')
}


/* Length predicates */

export const hasLength = memoizeLength('hasLength',
	n => value => value != null && Number.isInteger(value.length) && value.length === n
)

export const hasMinLength = memoizeLength('hasMinLength',
	n => value => value != null && Number.isInteger(value.length) && value.length >= n
)

export const hasMaxLength = memoizeLength('hasMaxLength',
	n => value => value != null && Number.isInteger(value.length) && value.length <= n
)


/* Size predicates (Set / Map) */

export const hasSize = memoizeLength('hasSize',
	n => value => value != null && Number.isInteger(value.size) && value.size === n
)

export const hasMinSize = memoizeLength('hasMinSize',
	n => value => value != null && Number.isInteger(value.size) && value.size >= n
)

export const hasMaxSize = memoizeLength('hasMaxSize',
	n => value => value != null && Number.isInteger(value.size) && value.size <= n
)


/* Preconfigured predicates */

export const isNonEmpty = hasMinLength(1)
export const isNonEmptyArray = and(isArray, isNonEmpty)
export const isNonEmptyString = and(isString, isNonEmpty)
