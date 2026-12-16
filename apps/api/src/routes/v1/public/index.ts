import { OpenAPIHono } from "@hono/zod-openapi";
import { handleZodError } from "@/libs/errors/main-util";
import type { HonoEnv } from "@/libs/types/hono-types";
import { registerGetBuiltinAsset } from "./get-builtin-asset";
import { registerGetPublicCertificate } from "./get-certificate";
import { registerGetPublicCertificateDownload } from "./get-certificate-download";
import { registerGetPublicCertificateImage } from "./get-certificate-image";
import { registerGetPublicCertificateLogo } from "./get-certificate-logo";
import { registerGetFontFile } from "./get-font-file";
import { registerGetFonts } from "./get-fonts";
import { registerPostCertificateEvent } from "./post-certificate-event";

/** Unauthenticated endpoints (`/v1/public`). */
export const publicApi = new OpenAPIHono<HonoEnv>({ defaultHook: handleZodError });

registerGetBuiltinAsset(publicApi);
registerGetFonts(publicApi);
registerGetFontFile(publicApi);
registerGetPublicCertificate(publicApi);
registerGetPublicCertificateImage(publicApi);
registerGetPublicCertificateLogo(publicApi);
registerGetPublicCertificateDownload(publicApi);
registerPostCertificateEvent(publicApi);
