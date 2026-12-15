import { render } from "@solidjs/web";
import { App } from "./app/App";
import "./styles/global.css";

const root = document.getElementById("app");
if (root === null) {
	throw new Error("index.html lacks the #app element");
}
render(() => <App />, root);
