import { createFileRoute } from "@tanstack/react-router";
import { ExportHistory } from "@/features/export-history/components/export-history";

export const Route = createFileRoute("/settings/export-history")({ component: ExportHistory });
