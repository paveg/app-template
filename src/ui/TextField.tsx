import { TextField as KTextField } from "@kobalte/core/text-field";
import { Show } from "solid-js";
import styles from "./TextField.module.css";

export type TextFieldProps = {
	label: string;
	name: string;
	value: string;
	onChange: (value: string) => void;
	description?: string;
	error?: string;
	required?: boolean;
	maxLength?: number;
};

export const TextField = (props: TextFieldProps) => (
	<KTextField
		name={props.name}
		value={props.value}
		onChange={(next) => props.onChange(next)}
		required={props.required}
		validationState={props.error === undefined ? "valid" : "invalid"}
		class={styles.root}
	>
		<KTextField.Label class={styles.label}>{props.label}</KTextField.Label>
		<KTextField.Input class={styles.control} maxlength={props.maxLength} />
		<Show when={props.description}>
			{(description) => (
				<KTextField.Description class={styles.hint}>{description()}</KTextField.Description>
			)}
		</Show>
		<KTextField.ErrorMessage class={styles.error}>{props.error}</KTextField.ErrorMessage>
	</KTextField>
);
