import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { type PersonalInfoValues, personalInfoSchema } from "@/features/account/schemas";

type PersonalInfoFormProps = { defaultValues: PersonalInfoValues };

export function PersonalInfoForm({ defaultValues }: PersonalInfoFormProps) {
	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isDirty, isSubmitting },
	} = useForm<PersonalInfoValues>({ resolver: zodResolver(personalInfoSchema), defaultValues });

	// ponytail: no API yet; replace with PATCH /auth/me
	const onSubmit = handleSubmit((values) => {
		reset(values);
		toast.success("Personal information saved");
	});

	return (
		<form onSubmit={onSubmit} noValidate>
			<FieldGroup>
				<div className="grid gap-5 sm:grid-cols-2">
					<Field data-invalid={!!errors.firstName}>
						<FieldLabel htmlFor="account-first-name">First Name</FieldLabel>
						<Input
							id="account-first-name"
							autoComplete="given-name"
							aria-invalid={!!errors.firstName}
							{...register("firstName")}
						/>
						<FieldError errors={[errors.firstName]} />
					</Field>
					<Field data-invalid={!!errors.lastName}>
						<FieldLabel htmlFor="account-last-name">Last Name</FieldLabel>
						<Input
							id="account-last-name"
							autoComplete="family-name"
							aria-invalid={!!errors.lastName}
							{...register("lastName")}
						/>
						<FieldError errors={[errors.lastName]} />
					</Field>
				</div>
				<Button type="submit" className="w-fit" disabled={!isDirty || isSubmitting}>
					Save
				</Button>
			</FieldGroup>
		</form>
	);
}
