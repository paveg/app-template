import { createSignal, Show } from "solid-js";
import { setTitle } from "../app/title";
import { authClient } from "../auth/client";
import { Button, Card, Stack } from "../ui";

const withGoogle = async () => {
	await authClient.signIn.social({ provider: "google", callbackURL: "/account" });
};

const Login = () => {
	setTitle("Sign in");
	const [error, setError] = createSignal<string>();

	const withPasskey = async () => {
		const result = await authClient.signIn.passkey();
		if (result?.error) {
			setError(result.error.message ?? "Passkey sign-in failed.");
			return;
		}
		window.location.assign("/account");
	};

	return (
		<Stack gap={6}>
			<h1>Sign in</h1>
			<Card>
				<Stack gap={4}>
					<Button onClick={withGoogle}>Continue with Google</Button>
					<Button variant="secondary" onClick={withPasskey}>
						Sign in with a passkey
					</Button>
					<Show when={error()}>{(message) => <p role="alert">{message()}</p>}</Show>
					<p>New here? Sign in with Google first, then add a passkey on your account page.</p>
				</Stack>
			</Card>
		</Stack>
	);
};

export default Login;
