import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import styles from "./Card.module.css";

export type CardProps = { title?: string; children: JSX.Element };

export const Card = (props: CardProps) => (
	<section class={styles.card}>
		<Show when={props.title}>{(title) => <h2 class={styles.title}>{title()}</h2>}</Show>
		{props.children}
	</section>
);
