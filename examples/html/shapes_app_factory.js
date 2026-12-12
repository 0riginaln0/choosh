import van from 'vanjs-core'

const { svg, circle, rect, line, polyline, text } = van.tags(
	'http://www.w3.org/2000/svg'
)


const View = () =>
	svg({
		viewBox: '0 0 400 400',
		width: '400',
		height: '400'
	},
		circle({
			cx: '50',
			cy: '50',
			r: '40',
			fill: 'red',
			stroke: 'currentColor',
			'stroke-width': '3'
		}),
		rect({
			x: '100',
			y: '10',
			width: '40',
			height: '40',
			fill: 'green',
			stroke: 'currentColor',
			'stroke-width': '2'
		}),
		line({
			x1: '20',
			y1: '200',
			x2: '200',
			y2: '20',
			stroke: 'blue',
			'stroke-width': '10',
			'stroke-linecap': 'round'
		}),
		polyline({
			points: '200,40 240,40 240,80 280,80 280,120 320,120 320,160',
			fill: 'none',
			stroke: 'red',
			'stroke-width': '4',
			'stroke-dasharray': '20,2',
		}),
		text({
			x: '130',
			y: '130',
			fill: 'currentColor',
			'text-anchor': 'middle',
			'dominant-baseline': 'central',
			transform: 'rotate(-45 130,130)'
		}, 'Welcome to Shapes Club')
	)

export function createShapesApp(mount) {
	van.add(mount, View)
}