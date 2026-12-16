import { z } from "zod";
import { paginationSchema } from "@/lib/infinite-list";
import { designDocumentSchema } from "@paperstamp/shared/design-document";

export const galleryCategorySchema = z.object({ id: z.string(), label: z.string() });
export type GalleryCategory = z.infer<typeof galleryCategorySchema>;

export const galleryCategoryListSchema = z.object({ data: z.array(galleryCategorySchema) });

/** A ready-made design from `GET /v1/gallery/templates`. */
export const galleryTemplateSchema = z.object({
	id: z.string(),
	name: z.string(),
	category: z.string(),
	orientation: z.enum(["landscape", "portrait"]),
	document: designDocumentSchema,
});
export type GalleryTemplate = z.infer<typeof galleryTemplateSchema>;

export const galleryTemplateListSchema = z.object({
	data: z.array(galleryTemplateSchema),
	pagination: paginationSchema,
});
