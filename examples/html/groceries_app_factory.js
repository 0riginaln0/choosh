import van from 'vanjs-core'

const { div, h1, ul, li } = van.tags

const View = () =>
	div(
		h1('My Grocery List'),
		ul(
			li('Black Beans'),
		    li('Limes'),
            li('Greek Yogurt'),
            li('Cilantro'),
            li('Honey'),
            li('Sweet Potatoes'),
            li('Cumin'),
            li('Chili Powder'),
            li('Quinoa'),
		)
	)

export function createGroceriesApp(mount) {
	van.add(mount, View)
}
