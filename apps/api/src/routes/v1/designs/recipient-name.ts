import type { z } from "@hono/zod-openapi";
import { OpenStatusApiError } from "@/libs/errors/main-util";
import { RECIPIENT_NAME } from "@/libs/issuance/attributes";
import type { DesignDocumentSchema } from "./schema";

/** Every design must show who the certificate is for. */
export function assertHasRecipientName(document: z.output<typeof DesignDocumentSchema>): void {
	if (document.elements.some((el) => el.kind === "text" && el.text.includes(RECIPIENT_NAME)))
		return;
	throw new OpenStatusApiError({
		code: "UNPROCESSABLE_ENTITY",
		message: `Add ${RECIPIENT_NAME} to the design: it's required`,
	});
}
