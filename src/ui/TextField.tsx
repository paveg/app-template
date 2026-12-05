import { Field } from "@base-ui/react/field";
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

/** A labelled single-line input with an optional hint and error. */
export const TextField = ({
	label,
	name,
	value,
	onChange,
	description,
	error,
	required,
	maxLength,
}: TextFieldProps) => (
	<Field.Root name={name} invalid={error !== undefined} className={styles.root}>
		<Field.Label className={styles.label}>{label}</Field.Label>
		<Field.Control
			className={styles.control}
			value={value}
			required={required}
			maxLength={maxLength}
			onValueChange={(next) => onChange(next)}
		/>
		{description === undefined ? null : (
			<Field.Description className={styles.hint}>{description}</Field.Description>
		)}
		{error === undefined ? null : (
			<Field.Error match className={styles.error}>
				{error}
			</Field.Error>
		)}
	</Field.Root>
);
