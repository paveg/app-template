import type { ReactNode } from "react";
import styles from "./Card.module.css";

export type CardProps = { title?: string; children: ReactNode };

export const Card = ({ title, children }: CardProps) => (
	<section className={styles.card}>
		{title === undefined ? null : <h2 className={styles.title}>{title}</h2>}
		{children}
	</section>
);
