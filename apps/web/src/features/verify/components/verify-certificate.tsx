import {
	BadgeCheckIcon,
	CalendarClockIcon,
	SearchXIcon,
	TriangleAlertIcon,
} from "lucide-react";
import { type ReactNode, useEffect } from "react";
import logo from "@/assets/logo.svg";
import { CertificateImage } from "@/components/shared/certificate-image";
import { IssuerMark } from "@/components/shared/issuer-mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CertificateActions } from "@/features/verify/components/certificate-actions";
import { type PublicCertificate, recordCertificateEvent } from "@/features/verify/public-certificate";
import { cn } from "@/lib/utils";

/** certificate and, below it, what it's for; status and actions beside them (in between on phones) */
const LAYOUT = "grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr]";

const LONG_DATE = new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeZone: "UTC" });

/** `YYYY-MM-DD` as a readable date (read as UTC so it never shifts a day). */
function formatIsoDate(value: string): string {
	return LONG_DATE.format(new Date(`${value}T00:00:00Z`));
}

type PublicShellProps = {
	/** who issued the certificate being shown; none while loading or if there isn't one */
	issuer?: PublicCertificate;
	children: ReactNode;
};

function PublicShell({ issuer, children }: PublicShellProps) {
	return (
		<div className="min-h-svh bg-muted/30">
			<header className="border-b bg-background">
				<div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
					{issuer?.issuerName && (
						<IssuerMark name={issuer.issuerName} logoUrl={issuer.issuerLogoUrl} color={issuer.brandColor} />
					)}
					{/* always there: the page vouches for the certificate, not the issuer */}
					<span className="ml-auto flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
						<span className="hidden sm:inline">Certificate verification by</span>
						<img src={logo} alt="Paperstamp" className="h-5 w-auto" />
					</span>
				</div>
			</header>
			<main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">{children}</main>
		</div>
	);
}

export function VerifyCertificatePending() {
	return (
		<PublicShell>
			<div className={LAYOUT} aria-busy>
				<Skeleton className="aspect-[1123/794] w-full" />
				<Skeleton className="h-[32rem] rounded-xl" />
			</div>
		</PublicShell>
	);
}

export function VerifyCertificateNotFound({ code }: { code: string }) {
	return (
		<PublicShell>
			<Card className="mx-auto max-w-lg items-center gap-3 p-10 text-center">
				<SearchXIcon className="size-12 text-muted-foreground/60" strokeWidth={1.5} />
				<h1 className="text-xl font-semibold">Certificate not found</h1>
				<p className="text-sm text-muted-foreground">
					No valid certificate has the code <span className="font-mono">{code.toUpperCase()}</span>. Check the link,
					or contact the organisation that issued it.
				</p>
			</Card>
		</PublicShell>
	);
}

export function VerifyCertificateError({ onRetry }: { onRetry: () => void }) {
	return (
		<PublicShell>
			<Card role="alert" className="mx-auto max-w-lg items-center gap-3 p-10 text-center">
				<TriangleAlertIcon className="size-10 text-amber-500" />
				<p className="text-sm text-muted-foreground">We couldn't check this certificate right now.</p>
				<Button variant="outline" onClick={onRetry}>
					Try again
				</Button>
			</Card>
		</PublicShell>
	);
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="flex min-w-0 flex-col gap-0.5">
			<dt className="text-xs text-muted-foreground">{label}</dt>
			<dd className="text-sm font-medium break-words">{children}</dd>
		</div>
	);
}

/** Whether it can be trusted: what someone checking the certificate came for. */
function VerificationStatus({ certificate }: { certificate: PublicCertificate }) {
	const issuer = certificate.issuerName || "the organisation";
	const isValid = certificate.status === "valid";
	return (
		<div role="status" className={cn("flex items-start gap-3 p-4", isValid ? "bg-success/10" : "bg-warning/15")}>
			{isValid ? (
				<BadgeCheckIcon className="size-5 shrink-0 text-success" aria-hidden />
			) : (
				<CalendarClockIcon className="size-5 shrink-0 text-warning" aria-hidden />
			)}
			<div className="flex min-w-0 flex-col gap-0.5">
				<p className="font-semibold">{isValid ? "Verified certificate" : "Expired certificate"}</p>
				<p className="text-sm break-words text-muted-foreground">
					{isValid ? `Issued by ${issuer} and valid today` : `Issued by ${issuer}, but no longer valid`}
				</p>
			</div>
		</div>
	);
}

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** What the certificate was awarded for. */
function AboutCertificate({ certificate }: { certificate: PublicCertificate }) {
	const { certificateTemplateDescription: description, type, level, format, duration, skills } = certificate;
	const facts = [
		{ label: "Type", value: type ? capitalize(type) : "Not specified" },
		{ label: "Format", value: format ? capitalize(format) : "Not specified" },
	];
	if (level) facts.push({ label: "Level", value: capitalize(level) });
	if (duration) {
		const unit = duration.value === 1 ? duration.unit.replace(/s$/, "") : duration.unit;
		facts.push({ label: "Duration", value: `${duration.value} ${unit}` });
	}

	return (
		<section aria-labelledby="about-heading" className="flex flex-col gap-5 border-t pt-6">
			<h2 id="about-heading" className="text-lg font-semibold">
				About this certificate
			</h2>
			{description && (
				<p className="max-w-prose text-sm leading-relaxed break-words whitespace-pre-line">{description}</p>
			)}
			<dl className="flex flex-wrap gap-x-10 gap-y-4">
				{facts.map(({ label, value }) => (
					<Detail key={label} label={label}>
						{value}
					</Detail>
				))}
			</dl>
			{skills.length > 0 && (
				<div className="flex flex-col gap-2">
					<h3 className="text-xs text-muted-foreground">Skills</h3>
					<ul className="flex flex-wrap gap-2">
						{skills.map((skill) => (
							<li key={skill} className="max-w-full rounded-md bg-muted px-2.5 py-1 text-sm break-words">
								{skill}
							</li>
						))}
					</ul>
				</div>
			)}
		</section>
	);
}

/** The public certificate page: the certificate next to its status and actions, then what it's for. */
export function VerifyCertificate({ certificate }: { certificate: PublicCertificate }) {
	const { code, issuerEmail } = certificate;

	useEffect(() => recordCertificateEvent(code, { type: "viewed" }), [code]);

	return (
		<PublicShell issuer={certificate}>
			<div className={LAYOUT}>
				<CertificateImage
					src={certificate.imageUrl}
					alt={`${certificate.certificateTemplateName} certificate awarded to ${certificate.recipientName}`}
					// portrait pages too fit on the screen next to the actions
					imageClassName="mx-auto w-auto max-w-full lg:max-h-[calc(100svh-8rem)]"
				/>
				<Card className="gap-0 py-0 lg:sticky lg:top-8 lg:row-span-2">
					<VerificationStatus certificate={certificate} />
					<div className="flex flex-col gap-6 p-5">
						<div className="flex flex-col gap-1">
							<h1 className="text-2xl font-semibold text-balance break-words">{certificate.recipientName}</h1>
							<p className="break-words text-muted-foreground">{certificate.certificateTemplateName}</p>
						</div>
						<CertificateActions certificate={certificate} />
						<dl className="grid grid-cols-2 gap-4 border-t pt-5">
							<Detail label="Issued">{formatIsoDate(certificate.issueDate)}</Detail>
							<Detail label={certificate.status === "expired" ? "Expired" : "Expires"}>
								{certificate.expirationDate ? formatIsoDate(certificate.expirationDate) : "Never"}
							</Detail>
							<div className="col-span-2">
								<Detail label="Certificate ID">
									<span className="font-mono">{code}</span>
								</Detail>
							</div>
						</dl>
						{issuerEmail && (
							<p className="text-sm text-muted-foreground">
								Something wrong?{" "}
								<a
									href={`mailto:${issuerEmail}?subject=${encodeURIComponent(`Certificate ${code}`)}`}
									className="font-medium text-foreground underline underline-offset-4"
								>
									Contact the issuer
								</a>
							</p>
						)}
					</div>
				</Card>
				<AboutCertificate certificate={certificate} />
			</div>
		</PublicShell>
	);
}
