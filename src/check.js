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

export const isElement = value => value instanceof Element
export const isUndefined = value => value === undefined
export const isNull = value => value === null;
export const isBoolean = value => typeof value === 'boolean'
export const isInteger = Number.isInteger
export const isNumber = value => typeof value === 'number' && Number.isFinite(value)
export const isPositiveNumber = value => isNumber(value) && value > 0
export const isNonNegativeNumber = value => isNumber(value) && value >= 0
export const isString = value => typeof value === 'string'
export const isArray = value => Array.isArray(value)
export const isFunction = value => typeof value === 'function'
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
export function isInstanceOf(Constructor) {
	if (typeof Constructor !== 'function') {
		throw new TypeError('[isInstanceOf] Expected a constructor.')
	}
	return namedPredicate(
		value => value instanceof Constructor,
		`isInstanceOf(${Constructor.name || 'anonymous'})`
	)
}


/* Membership */

export function isOneOf(values) {
	const allowed = toSet(values, 'isOneOf')
	return namedPredicate(
		value => allowed.has(value),
		'isOneOf'
	)
}


/* Set comparisons */

export function isEqualSet(expected) {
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

export const exactKeys = keys => checkKeys('exactKeys', keys, isEqualSet)
export const allowedKeys = keys => checkKeys('allowedKeys', keys, isSubsetOf)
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

export const isNonEmpty = hasMinLength(1)
export const isNonEmptyArray = and(isArray, isNonEmpty)
export const isNonEmptyString = and(isString, isNonEmpty)
