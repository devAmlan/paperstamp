import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, MailIcon, TypeIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "@/lib/toast";
import { DatePicker } from "@/components/shared/date-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { type CertificateInfoValues, certificateInfoSchema } from "@/features/certificates/schemas";
import type { IssuedCertificate } from "@/lib/certificate-types";

const ISO_DATE = new Intl.DateTimeFormat("en-CA");

function IconLabel({ htmlFor, icon, children }: { htmlFor: string; icon: ReactNode; children: ReactNode }) {
	return (
		<FieldLabel htmlFor={htmlFor}>
			{children}
			<span aria-hidden className="text-muted-foreground [&_svg]:size-3.5">
				{icon}
			</span>
		</FieldLabel>
	);
}

export function CertificateInfoForm({ certificate }: { certificate: IssuedCertificate }) {
	const {
		register,
		control,
		handleSubmit,
		formState: { errors, isDirty },
	} = useForm<CertificateInfoValues>({
		resolver: zodResolver(certificateInfoSchema),
		defaultValues: {
			name: certificate.name,
			email: certificate.recipientEmail,
			issueDate: certificate.createdAt ? ISO_DATE.format(certificate.createdAt) : "",
			expirationDate: certificate.expiresAt ? ISO_DATE.format(certificate.expiresAt) : "",
		},
	});

	// ponytail: no update endpoint yet, so saving only confirms locally
	function handleSave() {
		toast.success("Certificate saved");
	}

	return (
		<form onSubmit={handleSubmit(handleSave)} noValidate className="flex flex-col gap-6 p-6">
			<FieldGroup>
				<Field>
					<IconLabel htmlFor="certificate-name" icon={<TypeIcon />}>
						Name
					</IconLabel>
					<Input id="certificate-name" aria-invalid={!!errors.name} {...register("name")} />
					<FieldError errors={[errors.name]} />
				</Field>
				<Field>
					<IconLabel htmlFor="certificate-email" icon={<MailIcon />}>
						Email
					</IconLabel>
					<Input
						id="certificate-email"
						type="email"
						aria-invalid={!!errors.email}
						{...register("email")}
					/>
					<FieldError errors={[errors.email]} />
				</Field>
				<Field>
					<IconLabel htmlFor="certificate-issue-date" icon={<CalendarIcon />}>
						Issue Date
					</IconLabel>
					<Controller
						control={control}
						name="issueDate"
						render={({ field }) => (
							<DatePicker
								id="certificate-issue-date"
								value={field.value}
								onChange={field.onChange}
								onBlur={field.onBlur}
								aria-invalid={!!errors.issueDate}
							/>
						)}
					/>
					<FieldError errors={[errors.issueDate]} />
				</Field>
				<Field>
					<IconLabel htmlFor="certificate-expiration-date" icon={<CalendarIcon />}>
						Expiration Date
					</IconLabel>
					<Controller
						control={control}
						name="expirationDate"
						render={({ field }) => (
							<DatePicker
								id="certificate-expiration-date"
								value={field.value}
								onChange={field.onChange}
								onBlur={field.onBlur}
								placeholder="No expiration"
								isClearable
								aria-invalid={!!errors.expirationDate}
							/>
						)}
					/>
					<FieldError errors={[errors.expirationDate]} />
				</Field>
			</FieldGroup>
			<Button type="submit" className="self-start" disabled={!isDirty}>
				Save
			</Button>
		</form>
	);
}
