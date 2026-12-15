import { Button as KButton } from "@kobalte/core/button";
import type { JSX } from "@solidjs/web";
import styles from "./Button.module.css";

export type ButtonProps = {
	children: JSX.Element;
	variant?: "primary" | "secondary";
	type?: "button" | "submit";
	disabled?: boolean;
	onClick?: () => void | Promise<void>;
};

export const Button = (props: ButtonProps) => (
	<KButton
		type={props.type ?? "button"}
		disabled={props.disabled}
		onClick={() => void props.onClick?.()}
		class={styles.button}
		data-variant={props.variant ?? "primary"}
	>
		{props.children}
	</KButton>
);
