import { createRouter } from "@solidjs/router";
import { lazy } from "solid-js";

const devRoutes = import.meta.env.DEV
	? [{ path: "/dev/gallery", component: lazy(() => import("../pages/dev/Gallery")) }]
	: [];

export const Router = createRouter({
	routes: [
		{ path: "/", component: lazy(() => import("../pages/Home")) },
		{ path: "/login", component: lazy(() => import("../pages/Login")) },
		{ path: "/account", component: lazy(() => import("../pages/Account")) },
		...devRoutes,
		{ path: "*404", component: lazy(() => import("../pages/NotFound")) },
	],
});
