const RECIPIENT_Y = [38, 118, 198] as const;

/** one certificate going out to several recipients; uses theme colours */
export function IssueIllustration({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 360 300" fill="none" aria-hidden className={className}>
			<ellipse cx="180" cy="282" rx="130" ry="7" className="fill-primary/10" />
			<g className="stroke-primary/50" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 7">
				<path d="M190 128C215 128 200 68 232 68" />
				<path d="M190 148H232" />
				<path d="M190 168C215 168 200 228 232 228" />
			</g>
			{/* the certificate */}
			<g transform="rotate(-4 105 148)">
				<rect x="18" y="84" width="174" height="128" rx="12" className="fill-background stroke-primary/40" strokeWidth="1.5" />
				<rect x="26" y="92" width="158" height="112" rx="6" className="stroke-primary/25" strokeWidth="1.5" />
				<rect x="68" y="106" width="74" height="8" rx="4" className="fill-primary/70" />
				<rect x="84" y="121" width="42" height="4" rx="2" className="fill-primary/20" />
				<path
					d="M64 152c8-15 15-15 13-3s8 6 12-2 8-5 6 2 8 5 12-2 10-6 8 2 12 2 18-5"
					className="stroke-foreground/70"
					strokeWidth="3"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
				<path d="M58 164h94" className="stroke-primary/20" strokeWidth="1.5" />
				<rect x="40" y="180" width="46" height="4" rx="2" className="fill-primary/20" />
				<path d="M150 188l-7 30 13-6 13 6-7-30z" className="fill-primary/60" />
				<circle cx="156" cy="182" r="16" className="fill-primary stroke-background" strokeWidth="3" />
			</g>
			{/* recipients */}
			{RECIPIENT_Y.map((y) => (
				<g key={y} transform={`translate(236 ${y})`}>
					<rect width="108" height="60" rx="12" className="fill-background stroke-primary/40" strokeWidth="1.5" />
					<circle cx="30" cy="30" r="17" className="fill-primary/15" />
					<circle cx="30" cy="25" r="6" className="fill-primary/70" />
					<path d="M19 41c1-13 21-13 22 0a17 17 0 0 1-22 0z" className="fill-primary/70" />
					<rect x="56" y="21" width="38" height="6" rx="3" className="fill-foreground/60" />
					<rect x="56" y="34" width="26" height="5" rx="2.5" className="fill-primary/20" />
					<circle cx="104" cy="4" r="11" className="fill-primary stroke-background" strokeWidth="3" />
					<path
						d="M99 4l4 4 6-7"
						className="stroke-primary-foreground"
						strokeWidth="2.5"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</g>
			))}
			{/* sparkles */}
			<g className="fill-primary/50">
				<path d="M60 30l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" />
				<path d="M150 236l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
				<circle cx="160" cy="46" r="3" />
				<circle cx="34" cy="244" r="3" />
			</g>
		</svg>
	);
}
