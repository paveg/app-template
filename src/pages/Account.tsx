import { createMemo, createSignal, Show } from "solid-js";
import { getSignedInUser } from "../app/queries";
import { setTitle } from "../app/title";
import { authClient } from "../auth/client";
import { Button, Card, Stack } from "../ui";

const signOut = async () => {
	await authClient.signOut();
	window.location.assign("/");
};

const Account = () => {
	setTitle("Account");
	const user = createMemo(() => getSignedInUser());
	const [status, setStatus] = createSignal<string>();

	const addPasskey = async () => {
		const result = await authClient.passkey.addPasskey();
		setStatus(
			result?.error ? (result.error.message ?? "Could not add a passkey.") : "Passkey added.",
		);
	};

	return (
		<Stack gap={6}>
			<h1>Account</h1>
			<Card title={user().name}>
				<p>{user().email}</p>
				<Button onClick={addPasskey}>Add a passkey</Button>
				<Show when={status()}>{(message) => <p role="status">{message()}</p>}</Show>
				<Button variant="secondary" onClick={signOut}>
					Sign out
				</Button>
			</Card>
		</Stack>
	);
};

export default Account;
