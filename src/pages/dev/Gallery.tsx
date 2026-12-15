import { createSignal } from "solid-js";
import { Button, Card, Dialog, Stack, TextField } from "../../ui";

const Gallery = () => {
	const [opened, setOpened] = createSignal(false);
	const [text, setText] = createSignal("");
	const open = () => {
		setOpened(true);
	};
	const close = () => {
		setOpened(false);
	};
	return (
		<Stack gap={6}>
			<h1>Design system</h1>
			<Card title="Button">
				<Button>Primary</Button>
				<Button variant="secondary">Secondary</Button>
				<Button disabled>Disabled</Button>
			</Card>
			<Card title="TextField">
				<TextField label="Label" name="a" value={text()} onChange={setText} description="A hint" />
				<TextField label="With error" name="b" value="" onChange={setText} error="Required" />
			</Card>
			<Card title="Dialog">
				<Button onClick={open}>Open dialog</Button>
				<Dialog open={opened()} onOpenChange={setOpened} title="Dialog">
					<p>Kobalte handles focus, Escape and the overlay.</p>
					<Button onClick={close}>Close</Button>
				</Dialog>
			</Card>
		</Stack>
	);
};

export default Gallery;
