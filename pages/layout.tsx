import { Link, useShared } from "@void/react";
import type { ReactNode } from "react";
import "../src/styles/global.css";
import styles from "./layout.module.css";

const Layout = ({ children }: { children: ReactNode }) => {
	const { user } = useShared();
	return (
		<div className={styles.shell}>
			<header className={styles.header}>
				<Link href="/" className={styles.brand}>
					App Template
				</Link>
				<nav className={styles.nav}>
					{user ? <Link href="/account">{user.name}</Link> : <Link href="/login">Sign in</Link>}
				</nav>
			</header>
			<main className={styles.main}>{children}</main>
		</div>
	);
};

export default Layout;
