import { Stack } from "../ui";

export const ErrorView = (props: { error: unknown }) => (
	<Stack gap={4}>
		<h1>Something went wrong</h1>
		<p>{props.error instanceof Error ? props.error.message : "Unknown error"}</p>
		<a href="/">Back to the start</a>
	</Stack>
);
