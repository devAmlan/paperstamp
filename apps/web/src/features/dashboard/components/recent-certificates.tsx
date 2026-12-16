import { Link } from "@tanstack/react-router";
import { BadgeCheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import { IssueCertificatesButton } from "@/features/certificate-templates";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const COLUMNS = ["Name", "Email", "Certificate Template", "Issue Date", "Status"];

type RecentCertificatesProps = { table?: ReactNode };

export function RecentCertificates({ table }: RecentCertificatesProps) {
	return (
		<section className="flex flex-col gap-3">
			<div className="flex items-center justify-between">
				<h2 className="text-lg font-semibold">Recent Certificates</h2>
				<Button variant="link" nativeButton={false} render={<Link to="/certificates" />}>
					View All Certificates
				</Button>
			</div>
			<Card className="overflow-hidden py-0">
				{table ?? (
					<>
						<Table>
							<TableHeader className="bg-muted/40">
								<TableRow>
									{COLUMNS.map((c) => (
										<TableHead key={c} className="h-12 px-6">
											{c}
										</TableHead>
									))}
								</TableRow>
							</TableHeader>
						</Table>
						<CardContent className="flex min-h-72 flex-col items-center justify-center gap-4 text-center">
							<BadgeCheckIcon className="size-12 text-muted-foreground/50" />
							<p className="max-w-sm text-sm text-muted-foreground">
								Recent Certificates list will be available once you issue your first certificates.
							</p>
							<IssueCertificatesButton variant="outline">Issue Certificates</IssueCertificatesButton>
						</CardContent>
					</>
				)}
			</Card>
		</section>
	);
}
