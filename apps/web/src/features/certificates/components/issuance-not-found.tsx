import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function IssuanceNotFound() {
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
			<p className="text-muted-foreground">This issuance doesn't exist or was discarded.</p>
			<Button variant="outline" nativeButton={false} render={<Link to="/certificates" />}>
				Back to All Certificates
			</Button>
		</div>
	);
}
