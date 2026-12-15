import { revalidate } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import { fetch, FetchError } from "void/client";
import { getNotes } from "../app/queries";
import { setTitle } from "../app/title";
import { fieldErrors } from "../lib/field-errors";
import type { FieldErrors } from "../lib/field-errors";
import { Button, Card, Stack, TextField } from "../ui";

const Home = () => {
	setTitle("Notes");
	const notes = createMemo(() => getNotes());
	const [text, setText] = createSignal("");
	const [errors, setErrors] = createSignal<FieldErrors>({});
	const [pending, setPending] = createSignal(false);

	const addNote = async (event: SubmitEvent) => {
		event.preventDefault();
		setPending(true);
		try {
			await fetch("/api/notes", { method: "POST", body: { text: text() } });
			setText("");
			setErrors({});
			revalidate(getNotes.key);
		} catch (error) {
			if (!(error instanceof FetchError) || error.status !== 400) {
				throw error;
			}
			setErrors(fieldErrors(error.data));
		} finally {
			setPending(false);
		}
	};

	return (
		<Stack gap={6}>
			<h1>Notes</h1>
			<Card title="New note">
				<form onSubmit={(event) => void addNote(event)}>
					<Stack gap={4}>
						<TextField
							label="Note"
							name="text"
							value={text()}
							onChange={setText}
							error={errors().text}
							required
							maxLength={1000}
						/>
						<Button type="submit" disabled={pending()}>
							Add note
						</Button>
					</Stack>
				</form>
			</Card>
			<Show
				when={notes().length > 0}
				fallback={<p>No notes yet. Run `void db seed` to add a sample.</p>}
			>
				<Stack gap={2}>
					<For each={notes()}>
						{(note) => (
							<Card>
								<p>{note.text}</p>
							</Card>
						)}
					</For>
				</Stack>
			</Show>
		</Stack>
	);
};

export default Home;
