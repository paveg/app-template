import { setTitle } from "../app/title";
import { Stack } from "../ui";

const NotFound = () => {
	setTitle("Not found");
	return (
		<Stack gap={4}>
			<h1>Not found</h1>
			<p>No page lives at this address.</p>
			<a href="/">Back to the start</a>
		</Stack>
	);
};

export default NotFound;
