---
name: Copyable
description: Deliver requested output as one copyable fenced text block. Use when the user asks for a prompt, message, snippet, or other text to paste elsewhere, or asks for output to be copyable.
slash: true
---

Put the requested deliverable in exactly one fenced code block so the user can copy it in one action.

- Include the complete deliverable in the block, with nothing left outside it that the user would need to paste. Do not split it across several blocks.
- Keep commentary, explanations, and questions outside the block. Put only text intended for pasting inside it.
- Use `text` as the fence language unless the content is code or a format whose highlighting helps, such as `markdown`, `json`, or `bash`.
- When the content contains triple backticks, use a longer outer fence, such as four backticks, so nested fences survive intact.
- Write the content ready to use: no line-number prefixes, chat framing, or placeholders unless the user asked for them. Mark any unavoidable placeholder clearly, such as `<REPO_URL>`.
- Keep surrounding prose brief. A one-line lead-in or a short note after the block is enough.
- If the user asks for several separate items to copy individually, use one block per item and label each outside its block.
