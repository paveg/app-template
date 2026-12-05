import { useDisclosure } from "@mantine/hooks";
import { useState } from "react";
import { Button, Card, Dialog, Stack, TextField } from "../../src/ui";

/** Every part in src/ui, in each of its states. Add a section for each new part. */
const GalleryPage = () => {
	const [opened, { open, close }] = useDisclosure(false);
	const [text, setText] = useState("");
	return (
		<Stack gap={6}>
			<h1>Design system</h1>
			<Card title="Button">
				<Button>Primary</Button>
				<Button variant="secondary">Secondary</Button>
				<Button disabled>Disabled</Button>
			</Card>
			<Card title="TextField">
				<TextField label="Label" name="a" value={text} onChange={setText} description="A hint" />
				<TextField label="With error" name="b" value="" onChange={setText} error="Required" />
			</Card>
			<Card title="Dialog">
				<Button onClick={open}>Open dialog</Button>
				<Dialog open={opened} onOpenChange={(next) => (next ? open() : close())} title="Dialog">
					<p>State comes from useDisclosure (@mantine/hooks).</p>
					<Button onClick={close}>Close</Button>
				</Dialog>
			</Card>
		</Stack>
	);
};

export default GalleryPage;
