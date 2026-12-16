import type { ComponentProps } from "react";
import { ChooseDesignDialog } from "@/features/design-editor";
import { Button } from "@/components/ui/button";

type CreateDesignButtonProps = Omit<ComponentProps<typeof Button>, "render">;

/** Every "Create Design Template" entry point opens the design gallery first. */
export function CreateDesignButton({ children, ...props }: CreateDesignButtonProps) {
	return <ChooseDesignDialog trigger={<Button {...props}>{children}</Button>} />;
}
