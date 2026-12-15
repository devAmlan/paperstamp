/** a certificate with a card of its details: name, type, level and skills; uses theme colours */
export function TemplateIllustration({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 360 300" fill="none" aria-hidden className={className}>
			<ellipse cx="180" cy="276" rx="130" ry="8" className="fill-primary/10" />
			{/* the certificate */}
			<g transform="rotate(-5 140 120)">
				<rect x="30" y="44" width="220" height="156" rx="12" className="fill-background stroke-primary/40" strokeWidth="1.5" />
				<rect x="40" y="54" width="200" height="136" rx="6" className="stroke-primary/25" strokeWidth="1.5" />
				<rect x="62" y="74" width="90" height="10" rx="5" className="fill-primary/70" />
				<rect x="62" y="93" width="56" height="5" rx="2.5" className="fill-primary/20" />
				<path
					d="M64 132c8-15 15-15 13-3s8 6 12-2 8-5 6 2 8 5 12-2 10-6 8 2 12 2 18-5"
					className="stroke-foreground/70"
					strokeWidth="3"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
				<path d="M60 146h92" className="stroke-primary/20" strokeWidth="1.5" />
				<path d="M74 168l-6 24 10-5 10 5-6-24z" className="fill-primary/60" />
				<circle cx="78" cy="166" r="11" className="fill-primary stroke-background" strokeWidth="3" />
			</g>
			{/* its details */}
			<rect x="172" y="84" width="160" height="178" rx="14" className="fill-background stroke-primary/40" strokeWidth="1.5" />
			{/* name */}
			<rect x="188" y="102" width="36" height="5" rx="2.5" className="fill-primary/30" />
			<rect x="188" y="113" width="128" height="22" rx="6" className="fill-primary/5 stroke-primary/25" strokeWidth="1.5" />
			<rect x="197" y="121" width="70" height="6" rx="3" className="fill-foreground/60" />
			{/* type */}
			<rect x="188" y="147" width="28" height="5" rx="2.5" className="fill-primary/30" />
			<rect x="188" y="158" width="60" height="18" rx="9" className="fill-primary" />
			<path
				d="M199 167l4 4 7-8"
				className="stroke-primary-foreground"
				strokeWidth="2.5"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<rect x="216" y="164.5" width="22" height="5" rx="2.5" className="fill-primary-foreground" />
			<rect x="254" y="158" width="60" height="18" rx="9" className="stroke-primary/25" strokeWidth="1.5" />
			<rect x="270" y="164.5" width="28" height="5" rx="2.5" className="fill-primary/20" />
			{/* level */}
			<rect x="188" y="188" width="32" height="5" rx="2.5" className="fill-primary/30" />
			<rect x="188" y="200" width="128" height="6" rx="3" className="fill-primary/15" />
			<rect x="188" y="200" width="80" height="6" rx="3" className="fill-primary/70" />
			<circle cx="268" cy="203" r="7" className="fill-background stroke-primary" strokeWidth="3" />
			{/* skills */}
			<rect x="188" y="220" width="30" height="5" rx="2.5" className="fill-primary/30" />
			<g className="fill-primary/15">
				<rect x="188" y="231" width="44" height="15" rx="7.5" />
				<rect x="238" y="231" width="32" height="15" rx="7.5" />
				<rect x="276" y="231" width="40" height="15" rx="7.5" />
			</g>
			{/* sparkles */}
			<g className="fill-primary/50">
				<path d="M306 34l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" />
				<path d="M52 226l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
				<circle cx="270" cy="24" r="3" />
				<circle cx="20" cy="30" r="3" />
			</g>
		</svg>
	);
}
