import { z } from "zod";

/** POST / PUT のリクエストボディスキーマ */
export const noteFileBodySchema = z.object({
	name: z.string().min(1),
	content: z.string(),
});

export type NoteFileBodyInput = z.infer<typeof noteFileBodySchema>;
