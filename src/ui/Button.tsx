import { Button as BaseButton } from "@base-ui/react/button";
import type { ReactNode } from "react";
import styles from "./Button.module.css";

export type ButtonProps = {
	children: ReactNode;
	variant?: "primary" | "secondary";
	type?: "button" | "submit";
	disabled?: boolean;
	/** May return a promise; the button does not wait for it. */
	onClick?: () => void | Promise<void>;
};

/** The only button. Pick a variant; callers never restyle it. */
export const Button = ({
	children,
	variant = "primary",
	type = "button",
	disabled,
	onClick,
}: ButtonProps) => (
	<BaseButton
		type={type}
		disabled={disabled}
		focusableWhenDisabled
		onClick={onClick === undefined ? undefined : () => void onClick()}
		className={styles.button}
		data-variant={variant}
	>
		{children}
	</BaseButton>
);
