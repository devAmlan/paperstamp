/** How a certificate was downloaded, or where it was shared, on its public page. */
export const ENGAGEMENT_CHANNELS = ["pdf", "png", "linkedin", "linkedin_profile", "x", "facebook", "link"] as const;
export type EngagementChannel = (typeof ENGAGEMENT_CHANNELS)[number];

export const CHANNEL_LABELS: Record<EngagementChannel, string> = {
	pdf: "PDF download",
	png: "Image download",
	linkedin: "LinkedIn",
	linkedin_profile: "LinkedIn profile",
	x: "X",
	facebook: "Facebook",
	link: "Copied link",
};
