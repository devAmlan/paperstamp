import { type FilterGroup, pastDateFilter } from "@/lib/filters";
import type { IssuedCertificate } from "@/lib/certificate-types";

const DAY_MS = 24 * 60 * 60 * 1000;

function isExpired(c: IssuedCertificate): boolean {
	return c.expiresAt !== undefined && c.expiresAt.getTime() <= Date.now();
}

function isScheduled(c: IssuedCertificate): boolean {
	return c.scheduledAt !== undefined && c.scheduledAt.getTime() > Date.now();
}

export const CERTIFICATE_FILTERS: FilterGroup<IssuedCertificate>[] = [
	{
		label: "Certificate Template",
		options: [{ kind: "values", label: "Name", getValues: (c) => [c.templateName] }],
	},
	{
		label: "Certificate",
		options: [
			{
				kind: "choice",
				label: "Status",
				choices: [
					{ label: "Draft", matches: (c) => c.status.state === "draft" && !isScheduled(c) },
					{ label: "Scheduled", matches: isScheduled },
					{ label: "Issued", matches: (c) => c.status.state === "issued" && !isExpired(c) },
					{ label: "Expired", matches: isExpired },
				],
			},
			{
				kind: "choice",
				label: "Approval",
				choices: [
					{ label: "Pending", matches: (c) => c.status.state === "pending_approval" },
					{ label: "Approved", matches: (c) => c.status.state === "issued" || c.status.state === "expired" },
					{ label: "Rejected", matches: (c) => c.status.state === "rejected" },
				],
			},
			{
				kind: "choice",
				label: "Engagement",
				choices: [
					{ label: "Viewed", matches: (c) => c.status.isViewed },
					{ label: "Not viewed", matches: (c) => !c.status.isViewed },
					{ label: "Shared", matches: (c) => c.status.isShared },
					{ label: "Added to profile", matches: (c) => c.status.isAddedToProfile },
				],
			},
			pastDateFilter("Issue Date", (c) => c.createdAt),
			{
				kind: "choice",
				label: "Expiration Date",
				choices: [
					{
						label: "Next 30 days",
						matches: (c) =>
							c.expiresAt !== undefined &&
							!isExpired(c) &&
							c.expiresAt.getTime() - Date.now() < 30 * DAY_MS,
					},
					{ label: "Expired", matches: isExpired },
					{ label: "Has expiration", matches: (c) => c.expiresAt !== undefined },
					{ label: "No expiration", matches: (c) => c.expiresAt === undefined },
				],
			},
			{
				kind: "choice",
				label: "Schedule Date",
				choices: [
					{ label: "Scheduled", matches: isScheduled },
					{ label: "Not scheduled", matches: (c) => !isScheduled(c) },
				],
			},
		],
	},
	// v2 (email): sending and open tracking come with emails in v2
	// {
	// 	label: "Email",
	// 	options: [
	// 		{
	// 			kind: "choice",
	// 			label: "Status",
	// 			choices: [
	// 				{ label: "Sent", matches: (c) => c.status.isEmailed },
	// 				{ label: "Not sent", matches: (c) => !c.status.isEmailed },
	// 			],
	// 		},
	// 		{
	// 			kind: "choice",
	// 			label: "Engagement",
	// 			// ponytail: no email open tracking yet; a viewed certificate implies the email was opened
	// 			choices: [
	// 				{ label: "Opened", matches: (c) => c.status.isEmailed && c.status.isViewed },
	// 				{ label: "Not opened", matches: (c) => c.status.isEmailed && !c.status.isViewed },
	// 			],
	// 		},
	// 	],
	// },
];
