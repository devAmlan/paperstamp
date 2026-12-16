import type { ReactNode } from "react";

type SettingsSectionProps = {
	title: string;
	description?: string;
	/** keep the heading for screen readers when the fields already label the section */
	visuallyHiddenTitle?: boolean;
	children: ReactNode;
};

export function SettingsSection({
	title,
	description,
	visuallyHiddenTitle = false,
	children,
}: SettingsSectionProps) {
	const headingId = `settings-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
	return (
		<section aria-labelledby={headingId} className="flex flex-col gap-5 border-b py-8 last:border-b-0">
			<div className={visuallyHiddenTitle ? "sr-only" : "flex flex-col gap-1"}>
				<h2 id={headingId} className="text-lg font-medium">
					{title}
				</h2>
				{description && <p className="text-sm text-muted-foreground">{description}</p>}
			</div>
			{children}
		</section>
	);
}
