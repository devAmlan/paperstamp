import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ImageIcon, InfoIcon, PlusIcon, XIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "@/lib/toast";
import { LoadingButton } from "@/components/shared/loading-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useCreateTemplate, useUpdateTemplate } from "@/features/certificate-templates/api/template-mutations";
import { templateListQueryOptions, templateOptionsQueryOptions } from "@/features/certificate-templates/api/template-queries";
import { ATTACHABLE_DESIGNS_PARAMS } from "@/features/certificate-templates/attachable-designs";
import { AttachDesignDialog } from "@/features/certificate-templates/components/attach-design-dialog";
import {
	type AttachedDesignInfo,
	AttachedDesignCard,
} from "@/features/certificate-templates/components/attached-design-card";
import { type CreatedTemplate, TemplateCreatedDialog } from "@/features/certificate-templates/components/template-created-dialog";
import {
	type CertificateTemplate,
	DURATION_UNITS,
	TEMPLATE_FORMATS,
	TEMPLATE_LEVELS,
	TEMPLATE_TYPES,
	type TemplateFormValues,
	type TemplateOption,
	templateFormSchema,
	toFormValues,
	toTemplateBody,
} from "@/features/certificate-templates/schemas";
import { DESIGN_KIND_LABELS, designListQueryOptions } from "@/features/designs";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";

const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_SKILL_LENGTH = 50;

function Section({
	title,
	description,
	required,
	children,
}: {
	title: string;
	description: string;
	required?: boolean;
	children: ReactNode;
}) {
	return (
		<section className="flex flex-col gap-4">
			<div>
				<h2 className="text-lg font-semibold">
					{title}
					{required && <span className="ml-1 text-destructive">*</span>}
				</h2>
				<p className="text-sm text-muted-foreground">{description}</p>
			</div>
			{children}
		</section>
	);
}

function InfoLabel({ children, hint }: { children: ReactNode; hint: string }) {
	return (
		<FieldLabel>
			{children}
			<Tooltip>
				<TooltipTrigger render={<InfoIcon className="size-4 text-muted-foreground" />} />
				<TooltipContent>{hint}</TooltipContent>
			</Tooltip>
		</FieldLabel>
	);
}

/** a select over API values, showing their labels; picking the current value again clears it */
function SelectField<T extends string>({
	label,
	placeholder,
	values,
	options,
	value,
	onChange,
}: {
	/** omit when the field already has a visible label */
	label?: string;
	placeholder: string;
	/** allowed values, in order */
	values: readonly T[];
	/** labels from `GET /v1/certificate-templates/options` */
	options: readonly TemplateOption[];
	value: T | undefined;
	onChange: (value: T | undefined) => void;
}) {
	const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;
	return (
		<Field>
			{label && <FieldLabel>{label}</FieldLabel>}
			<Select
				value={value ?? null}
				onValueChange={(v) => {
					const next = values.find((x) => x === v);
					onChange(next === value ? undefined : next);
				}}
			>
				<SelectTrigger className="w-full" aria-label={label || placeholder}>
					<SelectValue placeholder={placeholder}>{(v: string | null) => (v ? labelOf(v) : placeholder)}</SelectValue>
				</SelectTrigger>
				<SelectContent>
					{values.map((v) => (
						<SelectItem key={v} value={v}>
							{labelOf(v)}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</Field>
	);
}

type TemplateFormProps = {
	/** edit mode: prefills the form and saves instead of creating */
	template?: CertificateTemplate;
};

export function TemplateForm({ template }: TemplateFormProps) {
	const isEditing = template !== undefined;
	const { activeWorkspace } = useSession();
	const { data: options } = useSuspenseQuery(templateOptionsQueryOptions);
	// names and kinds for attached designs (the same query the attach dialog uses)
	const designs = useQuery(designListQueryOptions(activeWorkspace.id, ATTACHABLE_DESIGNS_PARAMS));
	const queryClient = useQueryClient();
	// kept mounted so it's up to date once a template is created
	const templateCount = templateListQueryOptions(activeWorkspace.id, { limit: 1, offset: 0, sort: "-createdAt" });
	useQuery({ ...templateCount, enabled: !isEditing });
	const createTemplate = useCreateTemplate(activeWorkspace.id);
	const updateTemplate = useUpdateTemplate(activeWorkspace.id, template?.id ?? "");
	const isSaving = createTemplate.isPending || updateTemplate.isPending;

	const {
		control,
		register,
		handleSubmit,
		setError,
		formState: { errors },
	} = useForm<TemplateFormValues>({
		resolver: zodResolver(templateFormSchema),
		defaultValues: toFormValues(template),
	});
	const [skillInput, setSkillInput] = useState("");
	const [created, setCreated] = useState<CreatedTemplate | null>(null);
	const descriptionLength = useWatch({ control, name: "description" }).length;

	function designInfo(id: string): AttachedDesignInfo {
		const listed = designs.data?.data.find((d) => d.id === id);
		if (listed) return { id, name: listed.name, kind: DESIGN_KIND_LABELS[listed.kind] };
		const attached = template?.designs.find((d) => d.id === id);
		return { id, name: attached?.name ?? "Design" };
	}

	function handleSaveError(error: Error) {
		if (isApiError(error, 409) && error.message.includes("already exists")) {
			setError("name", { message: error.message });
			return;
		}
		toast.error(isApiError(error) ? error.message : "Couldn't save the certificate template. Please try again.");
	}

	const onSubmit = handleSubmit((values) => {
		const body = toTemplateBody(values);
		if (isEditing) {
			updateTemplate.mutate(body, {
				onSuccess: (saved) => toast.success(`“${saved.name}” saved`),
				onError: handleSaveError,
			});
		} else {
			createTemplate.mutate(body, {
				onSuccess: (saved) => {
					const total = queryClient.getQueryData(templateCount.queryKey)?.pagination.total;
					setCreated({ id: saved.id, name: saved.name, isFirst: total !== undefined && total <= 1 });
				},
				onError: handleSaveError,
			});
		}
	});

	return (
		<form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
			<div className="flex-1 overflow-y-auto">
				<div className="mx-auto flex max-w-3xl flex-col gap-10 px-6 py-8">
					<Section
						title="Name"
						required
						description="Specify the name of the occasion on which you would like to issue certificates."
					>
						<Field data-invalid={!!errors.name}>
							<Input placeholder="Certificate template name" aria-invalid={!!errors.name} {...register("name")} />
							<FieldError errors={[errors.name]} />
						</Field>
					</Section>

					<Separator />

					<Section title="Appearance" required description="Attach one or more designs to this certificate template.">
						<Controller
							control={control}
							name="designs"
							render={({ field, fieldState }) => {
								const attached = field.value.map(designInfo);

								function move(from: number, to: number) {
									const next = [...field.value];
									const [id] = next.splice(from, 1);
									if (id !== undefined) next.splice(to, 0, id);
									field.onChange(next);
								}

								return (
									<div className="flex flex-col gap-3">
										{attached.length > 0 && (
											<ul className="flex flex-col gap-3">
												{attached.map((d, index) => (
													<li key={d.id}>
														<AttachedDesignCard
															design={d}
															canMoveUp={index > 0}
															canMoveDown={index < attached.length - 1}
															onMoveUp={() => move(index, index - 1)}
															onMoveDown={() => move(index, index + 1)}
															onRemove={() => field.onChange(field.value.filter((id) => id !== d.id))}
														/>
													</li>
												))}
											</ul>
										)}
										<AttachDesignDialog
											attachedIds={field.value}
											onAttach={field.onChange}
											trigger={
												attached.length === 0 ? (
													<button
														type="button"
														aria-invalid={fieldState.invalid}
														className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-dashed bg-muted/30 text-sm transition-colors hover:bg-muted/50 aria-invalid:border-destructive"
													>
														<ImageIcon className="size-16 text-muted-foreground/40" strokeWidth={1} />
														<span className="flex items-center gap-2 font-medium">
															<PlusIcon className="size-4" /> Attach Design
														</span>
													</button>
												) : (
													<Button type="button" variant="outline" size="sm" className="w-fit">
														<PlusIcon /> Add Design
													</Button>
												)
											}
										/>
										<FieldError errors={[fieldState.error]} />
									</div>
								);
							}}
						/>
					</Section>

					<Separator />

					<Section
						title="Enhanced Details"
						description="Add more details about your event, such as type, level, format, duration, price, and related skills."
					>
						<FieldGroup>
							<div className="grid gap-4 sm:grid-cols-2">
								<Controller
									control={control}
									name="type"
									render={({ field }) => (
										<SelectField
											label="Type"
											placeholder="Select type"
											values={TEMPLATE_TYPES}
											options={options.types}
											value={field.value}
											onChange={field.onChange}
										/>
									)}
								/>
								<Controller
									control={control}
									name="level"
									render={({ field }) => (
										<SelectField
											label="Level"
											placeholder="Select level"
											values={TEMPLATE_LEVELS}
											options={options.levels}
											value={field.value}
											onChange={field.onChange}
										/>
									)}
								/>
								<Controller
									control={control}
									name="format"
									render={({ field }) => (
										<SelectField
											label="Format"
											placeholder="Select format"
											values={TEMPLATE_FORMATS}
											options={options.formats}
											value={field.value}
											onChange={field.onChange}
										/>
									)}
								/>
								<Field data-invalid={!!errors.durationValue || !!errors.durationUnit}>
									<FieldLabel>Duration</FieldLabel>
									<div className="flex gap-2">
										<Input
											type="number"
											min={0}
											step="any"
											placeholder="0"
											aria-label="Duration"
											aria-invalid={!!errors.durationValue}
											className="w-24"
											{...register("durationValue", {
												setValueAs: (v) => (v === "" || v === undefined ? undefined : Number(v)),
											})}
										/>
										<Controller
											control={control}
											name="durationUnit"
											render={({ field }) => (
												<div className="flex-1">
													<SelectField
														placeholder="Select time frame"
														values={DURATION_UNITS}
														options={options.durationUnits}
														value={field.value}
														onChange={field.onChange}
													/>
												</div>
											)}
										/>
									</div>
									<FieldError errors={[errors.durationValue, errors.durationUnit]} />
								</Field>
							</div>
						</FieldGroup>
					</Section>

					<Separator />

					<Section
						title="About & Skills"
						description="Add a detailed description of your event and the skills it covers."
					>
						<FieldGroup>
							<Field data-invalid={!!errors.description}>
								<InfoLabel hint="Shown on the public verification page.">Description</InfoLabel>
								<Textarea
									rows={4}
									maxLength={MAX_DESCRIPTION_LENGTH}
									placeholder="ex. The holder of this badge attended ACME's Healthcare Webinar dedicated to the impact of political decisions on healthcare."
									{...register("description")}
								/>
								<FieldDescription className="flex justify-between gap-4">
									<span>Plain text. Line breaks are kept; markdown isn't supported.</span>
									<span className="shrink-0 tabular-nums">
										{descriptionLength} / {MAX_DESCRIPTION_LENGTH}
									</span>
								</FieldDescription>
								<FieldError errors={[errors.description]} />
							</Field>
							<Controller
								control={control}
								name="skills"
								render={({ field, fieldState }) => {
									function addSkill(e: KeyboardEvent<HTMLInputElement>) {
										const skill = skillInput.trim();
										if (e.key !== "Enter" || !skill) return;
										e.preventDefault();
										const isDuplicate = field.value.some((s) => s.toLowerCase() === skill.toLowerCase());
										if (!isDuplicate) field.onChange([...field.value, skill]);
										setSkillInput("");
									}
									return (
										<Field data-invalid={fieldState.invalid}>
											<InfoLabel hint="Press Enter to add a skill.">Skills</InfoLabel>
											<Input
												placeholder="Start typing skill name..."
												maxLength={MAX_SKILL_LENGTH}
												value={skillInput}
												onChange={(e) => setSkillInput(e.target.value)}
												onKeyDown={addSkill}
											/>
											<FieldDescription>
												Press Enter to add each skill, up to {MAX_SKILL_LENGTH} characters.
											</FieldDescription>
											{field.value.length > 0 && (
												<div className="flex flex-wrap gap-2">
													{field.value.map((s) => (
														<Badge key={s} variant="secondary" className="gap-1">
															{s}
															<button
																type="button"
																aria-label={`Remove ${s}`}
																onClick={() => field.onChange(field.value.filter((x) => x !== s))}
															>
																<XIcon className="size-3" />
															</button>
														</Badge>
													))}
												</div>
											)}
											<FieldError errors={[fieldState.error]} />
										</Field>
									);
								}}
							/>
						</FieldGroup>
					</Section>
				</div>
			</div>
			<div className="flex shrink-0 justify-end border-t bg-background px-6 py-3">
				<LoadingButton type="submit" isLoading={isSaving} loadingText={isEditing ? "Saving…" : "Creating…"}>
					{isEditing ? "Save Changes" : "Create Certificate Template"}
				</LoadingButton>
			</div>
			<TemplateCreatedDialog template={created} />
		</form>
	);
}
