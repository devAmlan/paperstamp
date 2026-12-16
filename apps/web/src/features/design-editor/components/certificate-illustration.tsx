/** a finished certificate in front of two copies made from the same template; uses theme colours */
export function CertificateIllustration({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 360 300" fill="none" aria-hidden className={className}>
			<ellipse cx="180" cy="268" rx="120" ry="8" className="fill-primary/10" />
			{/* copies behind */}
			<g className="fill-background stroke-primary/25" strokeWidth="1.5">
				<rect x="58" y="62" width="244" height="172" rx="12" transform="rotate(-9 180 148)" />
				<rect x="58" y="62" width="244" height="172" rx="12" transform="rotate(5 180 148)" />
			</g>
			{/* the certificate */}
			<rect x="58" y="62" width="244" height="172" rx="12" className="fill-background stroke-primary/40" strokeWidth="1.5" />
			<rect x="68" y="72" width="224" height="152" rx="6" className="stroke-primary/25" strokeWidth="1.5" />
			<rect x="130" y="92" width="100" height="10" rx="5" className="fill-primary/70" />
			<rect x="150" y="112" width="60" height="5" rx="2.5" className="fill-primary/20" />
			{/* recipient's name, handwritten */}
			<path
				d="M116 150c10-18 18-18 16-4s10 8 14-2 10-6 8 2 10 6 14-2 12-8 10 2 12 4 16-4 12-4 10 2 14 4 24-6"
				className="stroke-foreground/70"
				strokeWidth="3"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path d="M108 166h144" className="stroke-primary/20" strokeWidth="1.5" />
			<rect x="88" y="190" width="72" height="5" rx="2.5" className="fill-primary/20" />
			<rect x="88" y="202" width="48" height="5" rx="2.5" className="fill-primary/20" />
			{/* seal */}
			<path d="M240 204l-10 42 18-9 18 9-10-42z" className="fill-primary/60" />
			<circle cx="248" cy="194" r="25" className="fill-primary stroke-background" strokeWidth="4" />
			<path
				d="M237 194l8 8 14-15"
				className="stroke-primary-foreground"
				strokeWidth="4"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			{/* sparkles */}
			<g className="fill-primary/50">
				<path d="M318 44l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" />
				<path d="M40 34l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
				<circle cx="286" cy="30" r="3" />
				<circle cx="28" cy="212" r="3" />
			</g>
		</svg>
	);
}
