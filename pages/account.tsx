import { useState } from "react";
import { authClient } from "../src/auth/client";
import { Button, Card, Stack } from "../src/ui";
import type { Props } from "./account.server";

const signOut = async () => {
	await authClient.signOut();
	window.location.assign("/");
};

const AccountPage = ({ name, email }: Props) => {
	const [status, setStatus] = useState<string | undefined>();

	const addPasskey = async () => {
		const result = await authClient.passkey.addPasskey();
		setStatus(
			result?.error ? (result.error.message ?? "Could not add a passkey.") : "Passkey added.",
		);
	};

	return (
		<Stack gap={6}>
			<h1>Account</h1>
			<Card title={name}>
				<p>{email}</p>
				<Button onClick={addPasskey}>Add a passkey</Button>
				{status === undefined ? null : <p role="status">{status}</p>}
				<Button variant="secondary" onClick={signOut}>
					Sign out
				</Button>
			</Card>
		</Stack>
	);
};

export default AccountPage;
