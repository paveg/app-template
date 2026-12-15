import type { JSX } from "@solidjs/web";
import styles from "./Stack.module.css";

export type StackProps = { gap?: 2 | 4 | 6 | 8; children: JSX.Element };

export const Stack = (props: StackProps) => (
	<div class={styles.stack} data-gap={props.gap ?? 4}>
		{props.children}
	</div>
);
