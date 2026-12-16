import { renderSVG } from "uqr";
import type { QrSource } from "@/features/design-editor/editor-store";
import { svgDataUrl } from "@/features/design-editor/svg";

export const VERIFICATION_URL_PLACEHOLDER = "[certificate.verification_url]";

export function verificationUrl(certificateUuid: string): string {
	return `${window.location.origin}/verify/${certificateUuid}`;
}

export const QR_SOURCE_LABEL: Record<QrSource, string> = {
	verification: "Verification page QR code",
	custom: "Custom URL QR code",
};

/** pure: QR code for `value` as an SVG data URL; no quiet zone so it lines up with its box */
export function qrDataUrl(value: string, color: string): string {
	return svgDataUrl(renderSVG(value || " ", { border: 0, blackColor: color, whiteColor: "transparent" }));
}
