import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { IssueCertificatesDialog } from "@/features/certificate-templates/components/issue-certificates-dialog";

export function IssueCertificatesButton(props: ComponentProps<typeof Button>) {
	return <IssueCertificatesDialog trigger={<Button {...props} />} />;
}
