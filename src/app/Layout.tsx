import type { JSX } from "@solidjs/web";
import { createMemo, Show } from "solid-js";
import styles from "./Layout.module.css";
import { getMe } from "./queries";

export const Layout = (props: { children: JSX.Element }) => {
	const me = createMemo(() => getMe());
	return (
		<div class={styles.shell}>
			<header class={styles.header}>
				<a href="/" class={styles.brand}>
					App Template
				</a>
				<nav class={styles.nav}>
					<Show when={me().user} fallback={<a href="/login">Sign in</a>}>
						{(user) => <a href="/account">{user().name}</a>}
					</Show>
				</nav>
			</header>
			<main class={styles.main}>{props.children}</main>
		</div>
	);
};
