import { scope, assert, assertEqual, assertThrows } from './cutest.js'
import {
	setChecks, namedPredicate, CheckError,
	ensure, ensureAlways, validate,
	or, and, not,
	isString, isNumber, isInteger, isPositiveNumber,
	isNonEmptyString, isNonEmptyArray,
	isObject, isRecord, isInstanceOf,
	isEqualSet, isSubsetOf, isSupersetOf,
	exactKeys, allowedKeys, hasKeys,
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
		'ensure throws CheckError with details on first failure',
		({ isAdult }) => {
			const err = assertThrows(() => ensure([17, isAdult]), CheckError)
			assertEqual(err.actual, 17)
			assertEqual(err.predicate, isAdult)
			assert(err.message.includes('Expected value to satisfy isAdult'))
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

	test('set operations: isEqualSet, isSubsetOf, isSupersetOf', ({ perms }) => {
		assert(isEqualSet(['b', 'a'])(new Set(['a', 'b'])))
		assert(isSupersetOf(['read', 'write'])(perms))
		assert(isSubsetOf(perms)(new Set(['read'])))
		assert(!isSubsetOf(['read'])(perms))
	})

	test('key checks work identically on Objects and Maps', ({ headers, env }) => {
		assert(exactKeys(['Authorization', 'Content-Type'])(headers))
		assert(allowedKeys(['Authorization', 'Content-Type', 'extra'])(headers))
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

	test('filledKeys ignores inherited prototype properties', () => {
		assert(!filledKeys(['toString', 'valueOf'])({}))
		assert(filledKeys(['toString'])({ toString: () => 'custom' }))
	})

	test('exactKeys and allowedKeys ignore Symbol keys', () => {
		const sym = Symbol('meta')
		const obj = { a: 1, [sym]: true }

		assert(exactKeys(['a'])(obj))
		assert(allowedKeys(['a'])(obj))
	})

})

const FILE = import.meta.url.split('/').pop()
console.log(`[cutest/${FILE}]: All tests passed!`)
