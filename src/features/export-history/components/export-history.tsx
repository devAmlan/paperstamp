import { useQuery } from "@tanstack/react-query";
import { DownloadIcon, InfoIcon, LoaderCircleIcon, RefreshCwIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type DataExport, EXPORT_RETENTION_DAYS, exportsQueryOptions } from "@/features/export-history/api/exports";
import { ExportHistoryEmptyState } from "@/features/export-history/components/export-history-empty-state";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import { apiDownload, isApiError } from "@/lib/api-client";

const NAMES: Record<DataExport["format"], string> = {
	csv: "Data export (CSV)",
	json: "Data export (JSON)",
	pdf: "PDF files (ZIP)",
	png: "PNG images (ZIP)",
};

const TYPES: Record<DataExport["format"], string> = { csv: "CSV", json: "JSON", pdf: "ZIP", png: "ZIP" };

const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const TIME = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function formatCreatedAt(date: Date): string {
	return `${DAY.format(date)} at ${TIME.format(date)}`;
}

function formatSize(bytes: number): string {
	if (bytes < 1000) return `${bytes} B`;
	if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} kB`;
	return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

/** Settings › Export History: files the signed-in person exported, downloadable again for 14 days. */
export function ExportHistory() {
	const { activeWorkspace } = useSession();
	const exports = useQuery(exportsQueryOptions(activeWorkspace.id));
	const total = exports.data?.pagination.total;
	const isEmpty = total === 0;

	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger className="md:hidden" />
				<Separator orientation="vertical" className="h-4 md:hidden" />
				<h1 className="font-medium">Export History</h1>
				<Button
					variant="outline"
					size="sm"
					className="ml-auto"
					disabled={exports.isFetching}
					onClick={() => void exports.refetch()}
				>
					<RefreshCwIcon className={exports.isFetching ? "animate-spin" : undefined} /> Check New Exports
				</Button>
			</header>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<div className="flex flex-col gap-4 px-6 py-6">
					{total !== undefined && !isEmpty && (
						<p className="text-sm font-medium">
							{total} {total === 1 ? "export" : "exports"}
						</p>
					)}
					{!isEmpty && (
						<p className="flex w-fit items-center gap-2 rounded-md border px-3 py-2 text-sm text-muted-foreground">
							<InfoIcon className="size-4 shrink-0" />
							Files you export are kept here for {EXPORT_RETENTION_DAYS} days, so you can download them
							again.
						</p>
					)}
					{exports.isPending ? (
						<div className="flex flex-col gap-2" aria-busy>
							<Skeleton className="h-12 rounded-md" />
							<Skeleton className="h-12 rounded-md" />
						</div>
					) : exports.isError ? (
						<div role="alert" className="flex items-center gap-3 text-sm text-muted-foreground">
							Couldn't load your exports.
							<Button variant="outline" size="sm" onClick={() => void exports.refetch()}>
								Try again
							</Button>
						</div>
					) : exports.data.data.length === 0 ? (
						<ExportHistoryEmptyState />
					) : (
						<div className="overflow-hidden rounded-lg border">
							<Table>
								<TableHeader className="bg-muted/40">
									<TableRow>
										<TableHead className="px-4">Name</TableHead>
										<TableHead className="px-4">Size</TableHead>
										<TableHead className="px-4">Type</TableHead>
										<TableHead className="px-4">Created At</TableHead>
										<TableHead className="px-4">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{exports.data.data.map((item) => (
										<ExportRow key={item.id} item={item} />
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</div>
			</div>
		</>
	);
}

function ExportRow({ item }: { item: DataExport }) {
	const canExport = useCan()("certificate.export");
	const [isDownloading, setIsDownloading] = useState(false);

	async function handleDownload() {
		setIsDownloading(true);
		try {
			await apiDownload(`/v1/exports/${item.id}/download`, item.fileName);
		} catch (e) {
			toast.error(isApiError(e) ? e.message : "Couldn't download the export. Please try again.");
		} finally {
			setIsDownloading(false);
		}
	}

	return (
		<TableRow>
			<TableCell className="px-4">
				<div className="flex flex-col">
					<span>{NAMES[item.format]}</span>
					<span className="text-sm text-muted-foreground">
						{item.itemCount} {item.itemCount === 1 ? "certificate" : "certificates"}
					</span>
				</div>
			</TableCell>
			<TableCell className="px-4">{formatSize(item.sizeBytes)}</TableCell>
			<TableCell className="px-4">{TYPES[item.format]}</TableCell>
			<TableCell className="px-4">{formatCreatedAt(item.createdAt)}</TableCell>
			<TableCell className="px-4">
				<Button
					variant="link"
					size="sm"
					className="px-0"
					disabled={isDownloading || !canExport}
					title={canExport ? undefined : "The workspace owner has turned off downloads for you"}
					onClick={() => void handleDownload()}
				>
					{isDownloading ? <LoaderCircleIcon className="animate-spin" /> : <DownloadIcon />} Download
				</Button>
			</TableCell>
		</TableRow>
	);
}
