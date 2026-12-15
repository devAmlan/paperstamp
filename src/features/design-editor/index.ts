/** Public surface of the design editor for other features; import from `@/features/design-editor`. */
export { assetSchema, toUpload } from "@/features/design-editor/api/asset-queries";
export { ChooseDesignDialog } from "@/features/design-editor/components/choose-design-dialog";
export { DesignDocumentPreview } from "@/features/design-editor/components/design-document-preview";
export { DesignThumbnail } from "@/features/design-editor/components/design-thumbnail";
export { fromDesignDocument } from "@/features/design-editor/design-document";
export type { Upload } from "@/features/design-editor/editor-store";
export { useUploadImages } from "@/features/design-editor/hooks/use-upload-images";
