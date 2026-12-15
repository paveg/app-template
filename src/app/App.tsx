import { Errored, Loading } from "solid-js";
import { ErrorView } from "./ErrorView";
import { Layout } from "./Layout";
import { Router } from "./router";

export const App = () => (
	<Router>
		{(route) => (
			<Errored fallback={(error) => <ErrorView error={error} />}>
				<Loading>
					<Layout>{route.children}</Layout>
				</Loading>
			</Errored>
		)}
	</Router>
);
