import { Form, useForm } from "@void/react";
import { Button, Card, Stack, TextField } from "../src/ui";
import type { Props } from "./index.server";

const HomePage = ({ notes }: Props) => {
	const form = useForm("/", { text: "" }, { resetOnSuccess: true });
	return (
		<Stack gap={6}>
			<h1>Notes</h1>
			<Card title="New note">
				<Form form={form}>
					<Stack gap={4}>
						<TextField
							label="Note"
							name="text"
							value={form.data.text}
							onChange={(text) => form.setData("text", text)}
							error={form.errors.text}
							required
							maxLength={1000}
						/>
						<Button type="submit" disabled={form.pending}>
							Add note
						</Button>
					</Stack>
				</Form>
			</Card>
			{notes.length === 0 ? (
				<p>No notes yet. Run `void db seed` to add a sample.</p>
			) : (
				<Stack gap={2}>
					{notes.map((note) => (
						<Card key={note.id}>
							<p>{note.text}</p>
						</Card>
					))}
				</Stack>
			)}
		</Stack>
	);
};

export default HomePage;
