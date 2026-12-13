// Inspired by https://github.com/taoensso/truss

let assertionsEnabled = true
export function setAssertionsEnabled(enabled) { assertionsEnabled = enabled }


/* Internal helpers */

function getType(value) {
	if (value === null) return 'null'
	if (Array.isArray(value)) return 'Array'
	if (typeof value === 'object') return value.constructor?.name || 'Object'
	return typeof value
}

function predicateName(predicate) {
	return predicate.assertionName || predicate.name || 'anonymous predicate'
}

export function namedPredicate(predicate, name) {
	const named = value => predicate(value)
	named.assertionName = name
	return named
}

function validatePredicates(name, predicates) {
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

function validateLength(n, name) {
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


/* Assertion & Validation */

export class AssertionError extends Error {
	constructor(value, predicate) {
		const expected = predicateName(predicate)
		super(
			`[Assert] Expected value to satisfy ${expected}.\n` +
			`Received type: ${getType(value)}`
		)
		this.name = 'AssertionError'
		this.actual = value
		this.predicate = predicate
	}
}

function checkAssertions(assertions) {
	for (const assertion of assertions) {
		if (!Array.isArray(assertion) || assertion.length < 2) {
			throw new TypeError('[ensure] Expected each assertion to be [value, ...predicates].')
		}
		const [value, ...predicates] = assertion
		for (const predicate of predicates) {
			if (typeof predicate !== 'function') {
				throw new TypeError('[ensure] Every predicate must be a function.')
			}
			if (!predicate(value)) {
				throw new AssertionError(value, predicate)
			}
		}
	}
	return true
}

export function ensure(...assertions) {
	return assertionsEnabled ? checkAssertions(assertions) : true
}

export function ensureAlways(...assertions) {
	return checkAssertions(assertions)
}

export function validate(...assertions) {
	const errors = []

	for (const assertion of assertions) {
		if (!Array.isArray(assertion) || assertion.length < 2) {
			throw new TypeError('[validate] Expected each assertion to be [value, ...predicates].')
		}

		const [value, ...predicates] = assertion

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
	validatePredicates('or', predicates)
	return namedPredicate(
		value => predicates.some(predicate => predicate(value)),
		`or(${predicates.map(predicateName).join(', ')})`
	)
}

export function and(...predicates) {
	validatePredicates('and', predicates)
	return namedPredicate(
		value => predicates.every(predicate => predicate(value)),
		`and(${predicates.map(predicateName).join(', ')})`
	)
}

export function not(predicate) {
	validatePredicates('not', [predicate])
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

export function hasExactlyKeys(keys) {
	const expected = toSet(keys, 'hasExactlyKeys')
	return namedPredicate(
		value => {
			const actual = getKeys(value)
			return actual !== null &&
				actual.size === expected.size &&
				[...actual].every(key => expected.has(key))
		},
		'hasExactlyKeys'
	)
}

export function hasOnlyKeys(keys) {
	const allowed = toSet(keys, 'hasOnlyKeys')
	return namedPredicate(
		value => {
			const actual = getKeys(value)
			return actual !== null &&
				[...actual].every(key => allowed.has(key))
		},
		'hasOnlyKeys'
	)
}

export function hasAtLeastKeys(keys) {
	const required = toSet(keys, 'hasAtLeastKeys')
	return namedPredicate(
		value => {
			const actual = getKeys(value)
			return actual !== null &&
				[...required].every(key => actual.has(key))
		},
		'hasAtLeastKeys'
	)
}


/* Non-nullish values at keys */

export function hasNonNullishValuesAtKeys(keys) {
	const required = toSet(keys, 'hasNonNullishValuesAtKeys')
	return namedPredicate(
		value => {
			if (value instanceof Map) {
				return [...required].every(
					key => value.has(key) && value.get(key) != null
				)
			}
			if (value === null || typeof value !== 'object') {
				return false
			}
			return [...required].every(
				key => Object.hasOwn(value, key) && value[key] != null
			)
		},
		'hasNonNullishValuesAtKeys'
	)
}


/* Length predicates */

export function hasLength(n) {
	validateLength(n, 'hasLength')
	return namedPredicate(
		value => value != null &&
			Number.isInteger(value.length) &&
			value.length === n,
		`hasLength(${n})`
	)
}

export function hasMinLength(n) {
	validateLength(n, 'hasMinLength')
	return namedPredicate(
		value => value != null &&
			Number.isInteger(value.length) &&
			value.length >= n,
		`hasMinLength(${n})`
	)
}

export function hasMaxLength(n) {
	validateLength(n, 'hasMaxLength')
	return namedPredicate(
		value => value != null &&
			Number.isInteger(value.length) &&
			value.length <= n,
		`hasMaxLength(${n})`
	)
}


/* Size predicates (Set / Map) */

export function hasSize(n) {
	validateLength(n, 'hasSize')
	return namedPredicate(
		value => value != null &&
			Number.isInteger(value.size) &&
			value.size === n,
		`hasSize(${n})`
	)
}

export function hasMinSize(n) {
	validateLength(n, 'hasMinSize')
	return namedPredicate(
		value => value != null &&
			Number.isInteger(value.size) &&
			value.size >= n,
		`hasMinSize(${n})`
	)
}

export function hasMaxSize(n) {
	validateLength(n, 'hasMaxSize')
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








/* Usage


class Money {
	constructor(amount, currency) {
		this.amount = amount
		this.currency = currency
	}
}

const isPositiveNumber = namedPredicate(
	value => isNumber(value) && value > 0,
	'isPositiveNumber'
)
const isCurrency = isOneOf(['USD', 'EUR', 'GBP'])
const isDate = isInstanceOf(Date)

const isMoney = namedPredicate(
	and(
		isInstanceOf(Money),
		value => isPositiveNumber(value.amount),
		value => isCurrency(value.currency)
	),
	'isMoney'
)

const invoice = {
	id: 'INV-2024-001',
	total: new Money(1250.5, 'EUR'),
	tags: ['b2b', 'priority'],
	owner: { name: 'Boryan', age: 43 },
	issuedAt: new Date('2024-01-15'),
	onApprove: () => { },
	discount: null
}

const report = validate(
	[invoice.id, isString, hasMinLength(3)],
	[invoice.total, isMoney],
	[invoice.tags, isArray, isNonEmptyArray],
	[invoice.owner, isRecord],
	[invoice.total, isObject, not(isRecord)],
	[invoice.issuedAt, isDate, not(isString)],
	[invoice.onApprove, isFunction],
	[invoice.discount, isNumber],
	[invoice.missing, isString]
)

console.log(report.ok)
// false
console.log(report.errors)
// [
//   {
//     actual: null, predicate: [Function: isNumber],
//     message: '[Validate] Expected value to satisfy isNumber.'
//   },
//   {
//     actual: undefined, predicate: [Function: isString],
//     message: '[Validate] Expected value to satisfy isString.'
//   }
// ]




const isId = or(isString, isNumber)

const isNotBlank = and(isString, not(value => value.trim() === ''))

const isSlug = and(
	isString,
	hasAnyLength,
	not(value => /\s/.test(value)),
	value => value === value.toLowerCase()
)

const isPriority = or(
	and(isNumber, value => value >= 8),
	isOneOf(['high', 'urgent'])
)

console.log(predicateName(isPriority))
// or(and(isNumber, anonymous predicate), isOneOf)

const compositionReport = validate(
	['INV-1', isId],         // v
	[42, isId],              // v
	[[], isId],              // x
	['   ', isNotBlank],     // x
	['', isNotBlank],        // x
	['hello-world', isSlug], // v
	['Hello World', isSlug], // x
	[9, isPriority],         // v
	['urgent', isPriority],  // v
	[5, isPriority]          // x
)

console.log(compositionReport.errors)

try {
	ensure(
		['abc', isNonEmptyString, hasAnyLength], // v
		[[1, 2], isNonEmptyArray, hasAtLeastTwo] // v
	)
} catch (error) {
	console.log("Ensure throws an error. Not at this case though...")
}




const tokens = new Set(['read', 'write'])
const scores = new Map([['alice', 10], ['bob', 7]])

const sizeReport = validate(
	['hello', hasLength(5), hasMinLength(3), hasMaxLength(10)],  // v
	['toolong', hasMaxLength(3)],                                // x
	[[1, 2, 3], hasLength(3), hasMinLength(1), hasMaxLength(5)], // v
	[[], hasMinLength(1)],                                       // x
	[tokens, hasSize(2), hasMinSize(1), hasMaxSize(5)],          // v
	[tokens, hasMinSize(3)],                                     // x
	[scores, hasSize(2), hasMaxSize(2)],                         // v
	[null, hasLength(0)],                                        // x
	[{}, hasSize(0)]                                             // x
)




const requiredPermissions = new Set(['read', 'write'])
const userPermissions = new Set(['read', 'write', 'admin'])

const setReport = validate(
	[new Set(['a', 'b']), setEquals(['b', 'a'])],           // v
	[new Set(['a']), setEquals(['a', 'b'])],                // x
	[['a', 'b'], setEquals(['a', 'b'])],                    // x
	[userPermissions, isSupersetOf(requiredPermissions)],   // v
	[new Set(['read']), isSupersetOf(requiredPermissions)], // x
	[new Set(['read']), isSubsetOf(userPermissions)],       // v
	[userPermissions, isSubsetOf(['read', 'write'])],       // x
	[requiredPermissions, and(isSubsetOf(userPermissions), isSupersetOf(requiredPermissions))] // ✓
)




const headers = { 'content-type': 'application/json', authorization: 'Bearer' }
const env = new Map([['API_URL', 'https://x'], ['DEBUG', '']])

const keyReport = validate(
	[headers, hasExactlyKeys(['content-type', 'authorization'])],     // v
	[headers, hasExactlyKeys(['content-type'])],                      // x
	[headers, hasOnlyKeys(['content-type', 'authorization', 'x'])],   // v
	[{ a: 1, z: 2 }, hasOnlyKeys(['a', 'b'])],                        // x
	[headers, hasAtLeastKeys(['authorization'])],                     // v
	[{ a: 1 }, hasAtLeastKeys(['a', 'b'])],                           // x

	[env, hasExactlyKeys(['API_URL', 'DEBUG'])],                      // v
	[env, hasOnlyKeys(['API_URL'])],                                  // x

	[{ id: 1, name: null }, hasNonNullishValuesAtKeys(['id'])],       // v
	[{ id: 1, name: null }, hasNonNullishValuesAtKeys(['name'])],     // x
	[{ id: 1 }, hasNonNullishValuesAtKeys(['name'])],                 // x
	[env, hasNonNullishValuesAtKeys(['API_URL'])],                    // v
	[env, hasNonNullishValuesAtKeys(['DEBUG'])],                      // v
	[new Map([['X', null]]), hasNonNullishValuesAtKeys(['X'])]        // x
)



const isAdult = namedPredicate(v => isNumber(v) && v >= 18, 'isAdult')
const age = 17

// `ensure` throws on the first failing assertion
try {
	ensure([age, isAdult])
} catch (error) {
	console.log(error instanceof AssertionError)   // true
	console.log(error.name)                        // 'AssertionError'
	console.log(error.actual)                      // 17
	console.log(predicateName(error.predicate))    // 'isAdult'
	console.log(error.message)
	// [Assert] Expected value to satisfy isAdult.
	// Received type: number
}

// `assertionsEnabled` turns `ensure` into a no-op; `ensureAlways` ignores it
assertionsEnabled = false
ensure([age, isAdult])                             // silently skipped
try { ensureAlways([age, isAdult]) } catch (e) { console.log(e.name) }  // 'AssertionError'
assertionsEnabled = true

// `validate` never throws for failed predicates — it collects every error
const { ok, errors } = validate(
	[1, isString],
	[null, isAdult]
)
console.log(ok, errors.length) // false 2



*/