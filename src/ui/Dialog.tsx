import { Dialog as KDialog } from "@kobalte/core/dialog";
import type { JSX } from "@solidjs/web";
import styles from "./Dialog.module.css";

export type DialogProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	children: JSX.Element;
};

export const Dialog = (props: DialogProps) => (
	<KDialog open={props.open} onOpenChange={(next) => props.onOpenChange(next)}>
		<KDialog.Portal>
			<KDialog.Overlay class={styles.backdrop} />
			<KDialog.Content class={styles.popup}>
				<KDialog.Title class={styles.title}>{props.title}</KDialog.Title>
				{props.children}
			</KDialog.Content>
		</KDialog.Portal>
	</KDialog>
);
