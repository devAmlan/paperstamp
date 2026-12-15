import { readableOn } from "@/lib/color";

type IssuerMarkProps = {
	name: string;
	logoUrl: string | null;
	/** brand colour; none = the app's own */
	color: string | null;
};

/** the issuer's logo, or their initial on their brand colour, next to their name */
export function IssuerMark({ name, logoUrl, color }: IssuerMarkProps) {
	return (
		<>
			{logoUrl ? (
				<img src={logoUrl} alt="" className="max-h-8 max-w-32 shrink-0 object-contain" />
			) : (
				<span
					aria-hidden
					className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground"
					// dynamic: brand colour
					style={color ? { backgroundColor: color, color: readableOn(color) } : undefined}
				>
					{name.charAt(0).toUpperCase()}
				</span>
			)}
			<span className="truncate font-medium">{name}</span>
		</>
	);
}
