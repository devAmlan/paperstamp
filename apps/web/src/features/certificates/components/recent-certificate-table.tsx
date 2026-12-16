import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CertificateStatusIcons, CertificateStatusIconsSkeleton } from "@/features/certificates/components/certificate-status-icons";
import { formatDate } from "@/lib/format-date";
import type { IssuedCertificate } from "@/lib/certificate-types";
import { cn } from "@/lib/utils";

const COLUMNS = ["Name", "Email", "Certificate Template", "Issue Date", "Status"];

function RecentTable({ children, isBusy }: { children: ReactNode; isBusy?: boolean }) {
	return (
		<Table aria-busy={isBusy}>
			<TableHeader className="bg-muted/40">
				<TableRow>
					{COLUMNS.map((c) => (
						<TableHead key={c} className="h-12 px-6">
							{c}
						</TableHead>
					))}
				</TableRow>
			</TableHeader>
			<TableBody>{children}</TableBody>
		</Table>
	);
}

/** The given certificates in order (the caller fetches the newest ones). */
export function RecentCertificateTable({ certificates }: { certificates: IssuedCertificate[] }) {
	return (
		<RecentTable>
			{certificates.map((c) => (
				<TableRow key={c.id}>
					<TableCell className="px-6 font-medium">
						<Link
							to="/certificates/$certificateId"
							params={{ certificateId: c.id }}
							className="hover:text-primary hover:underline"
						>
							{c.name}
						</Link>
					</TableCell>
					<TableCell className="px-6 text-muted-foreground">{c.recipientEmail}</TableCell>
					<TableCell className="px-6">{c.templateName}</TableCell>
					<TableCell className="px-6">{formatDate(c.createdAt)}</TableCell>
					<TableCell className="px-6">
						<CertificateStatusIcons status={c.status} />
					</TableCell>
				</TableRow>
			))}
		</RecentTable>
	);
}

/** Widths of typical values, per column before Status. */
const SKELETON_WIDTHS = ["w-28", "w-44", "w-40", "w-24"];

/** The table while its certificates load. */
export function RecentCertificateTableSkeleton({ rows }: { rows: number }) {
	return (
		<RecentTable isBusy>
			{Array.from({ length: rows }, (_, row) => (
				<TableRow key={row}>
					{SKELETON_WIDTHS.map((width) => (
						<TableCell key={width} className="px-6">
							<Skeleton className={cn("my-0.5 h-4", width)} />
						</TableCell>
					))}
					<TableCell className="px-6">
						<CertificateStatusIconsSkeleton />
					</TableCell>
				</TableRow>
			))}
		</RecentTable>
	);
}
