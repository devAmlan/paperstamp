import { CheckIcon, DownloadIcon, LinkIcon, LoaderCircleIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	linkedInProfileUrl,
	type PublicCertificate,
	publicDownloadPath,
	recordCertificateEvent,
	type ShareChannel,
} from "@/features/verify/public-certificate";
import { apiDownload, isApiError } from "@/lib/api-client";
import { readableOn } from "@/lib/color";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

/** Brand marks (lucide has none), on a 24×24 grid. */
const BRAND_PATHS = {
	linkedin:
		"M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
	x: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
	facebook:
		"M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z",
};

function BrandIcon({ brand }: { brand: keyof typeof BRAND_PATHS }) {
	return (
		<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
			<path d={BRAND_PATHS[brand]} />
		</svg>
	);
}

function ActionRow({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div role="group" aria-label={label} className="flex items-center gap-2">
			<span className="w-20 shrink-0 text-sm text-muted-foreground">{label}</span>
			{children}
		</div>
	);
}

type DownloadFormat = "pdf" | "png";

/** Add to LinkedIn, download and share. Shares are recorded for the issuer's analytics. */
export function CertificateActions({ certificate }: { certificate: PublicCertificate }) {
	const [downloading, setDownloading] = useState<DownloadFormat | null>(null);
	const [isCopied, setIsCopied] = useState(false);
	const { code, brandColor } = certificate;
	const pageUrl = `${window.location.origin}/verify/${code}`;
	const url = encodeURIComponent(pageUrl);
	const text = encodeURIComponent(`${certificate.recipientName} – ${certificate.certificateTemplateName}`);

	const recordShare = (channel: ShareChannel) => recordCertificateEvent(code, { type: "shared", channel });

	async function handleDownload(format: DownloadFormat) {
		setDownloading(format);
		try {
			await apiDownload(publicDownloadPath(code, format), `certificate-${code}.${format}`);
		} catch (e) {
			toast.error(isApiError(e) ? e.message : "Couldn't download the certificate. Please try again.");
		} finally {
			setDownloading(null);
		}
	}

	async function handleCopy() {
		try {
			await navigator.clipboard.writeText(pageUrl);
		} catch {
			toast.error("Couldn't copy the link. Copy it from the address bar instead.");
			return;
		}
		recordShare("link");
		setIsCopied(true);
		setTimeout(() => setIsCopied(false), 2000);
	}

	const shareLinks = [
		{
			brand: "linkedin",
			label: "Share on LinkedIn",
			href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
		},
		{ brand: "x", label: "Share on X", href: `https://x.com/intent/tweet?url=${url}&text=${text}` },
		{
			brand: "facebook",
			label: "Share on Facebook",
			href: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
		},
	] as const;

	return (
		<div className="flex flex-col gap-3">
			<Button
				nativeButton={false}
				onClick={() => recordShare("linkedin_profile")}
				className={cn("h-11", brandColor && "hover:opacity-90")}
				// dynamic: the issuer's brand colour with a readable label
				style={
					brandColor
						? { backgroundColor: brandColor, borderColor: brandColor, color: readableOn(brandColor) }
						: undefined
				}
				render={<a href={linkedInProfileUrl(certificate, pageUrl)} target="_blank" rel="noopener noreferrer" />}
			>
				<BrandIcon brand="linkedin" />
				{/* trimmed to the capitals, so the icon centres on the letters rather than the line box */}
				<span className="[text-box:trim-both_cap_alphabetic]">Add to LinkedIn profile</span>
			</Button>
			<ActionRow label="Download">
				{(["pdf", "png"] as const).map((format) => (
					<Button
						key={format}
						variant="outline"
						className="h-10 flex-1"
						disabled={downloading !== null}
						onClick={() => void handleDownload(format)}
					>
						{downloading === format ? <LoaderCircleIcon className="animate-spin" /> : <DownloadIcon />}
						{format === "pdf" ? "PDF" : "Image"}
					</Button>
				))}
			</ActionRow>
			<ActionRow label="Share">
				{shareLinks.map(({ brand, label, href }) => (
					<Button
						key={brand}
						variant="outline"
						className="h-10 flex-1 px-0"
						nativeButton={false}
						aria-label={label}
						title={label}
						onClick={() => recordShare(brand)}
						render={<a href={href} target="_blank" rel="noopener noreferrer" />}
					>
						<BrandIcon brand={brand} />
					</Button>
				))}
				<Button
					variant="outline"
					className="h-10 flex-1 px-0"
					aria-label={isCopied ? "Link copied" : "Copy link"}
					title="Copy link"
					onClick={() => void handleCopy()}
				>
					{isCopied ? <CheckIcon className="text-success" /> : <LinkIcon />}
				</Button>
			</ActionRow>
		</div>
	);
}
