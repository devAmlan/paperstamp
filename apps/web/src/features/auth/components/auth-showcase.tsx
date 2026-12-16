import { BadgeCheckIcon, PenToolIcon, QuoteIcon, SendIcon } from "lucide-react";

const HIGHLIGHTS = [
	{ icon: <PenToolIcon />, label: "Design reusable certificate templates" },
	{ icon: <SendIcon />, label: "Issue to one recipient or thousands at once" },
	{ icon: <BadgeCheckIcon />, label: "Let anyone verify a certificate in seconds" },
];

export function AuthShowcase() {
	return (
		<aside className="hidden flex-col justify-center gap-16 border-l bg-card px-12 py-16 text-card-foreground lg:flex xl:px-24">
			<div className="flex max-w-xl flex-col gap-8">
				<QuoteIcon className="size-16 fill-current text-primary" aria-hidden />
				<p className="text-3xl leading-snug font-medium tracking-tight xl:text-4xl">
					Design certificates once, issue them to everyone, and make every one of them verifiable.
				</p>
			</div>
			<ul className="flex flex-col gap-4 text-sm">
				{HIGHLIGHTS.map((h) => (
					<li key={h.label} className="flex items-center gap-3">
						<span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground [&_svg]:size-4">
							{h.icon}
						</span>
						{h.label}
					</li>
				))}
			</ul>
		</aside>
	);
}
