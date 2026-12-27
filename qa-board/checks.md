# Security, accessibility and speed

Every skill that analyses or tests uses this list. Read only the rows that match the change. For each one that matches, make it an impact or a scenario. If no row matches, say it in one line, with the reason.

## Security

| When the change has | Check |
|---|---|
| A new endpoint or a new action | Call it with no sign-in, and with each role. The answer must follow the permissions, also when the button is hidden on the screen |
| An id in the address or in the body | Use the id of another customer. The answer must not show that it exists |
| A text that a person types | Send quotes, `<script>`, an emoji, a very long text and only spaces. It must be kept as text or refused, never run |
| A limit, a count or a balance | Send many requests at the same time, and not only one by one |
| Sign-in, sessions or passwords | Sign out and use the old session. Try many wrong passwords, and then the right one |
| A file or an address that the server opens | Try another type, a very large file and an internal address |
| An error message or a log | It must have no password, token, query or personal data |

Test security only in an environment where you may, with data made for the test. Never look for a way to stop the service.

## Accessibility

| When the change has | Check |
|---|---|
| A new screen or component | Use it only with the keyboard: the order makes sense, the focus is visible, and nothing traps it |
| A field | It has a visible label, and its error says what to do and is announced |
| An icon or a picture | It has a text for a screen reader, or it is only decoration |
| Colour | The text has enough contrast, light and dark, and colour is not the only sign |
| A layout | At 375 pixels wide, and with zoom at 200%, nothing is cut and the page does not scroll sideways |
| A message that appears alone | A screen reader announces it, and it stays long enough to be read |

An automatic check finds only part of this. A person decides if it is clear.

## Speed

| When the change has | Check |
|---|---|
| A list, a search or a report | Use as much data as a large customer has, and compare with the old version |
| A new query | It does not run once for each row, and it has an index for its filter |
| A new library, picture or font | The size of the page, compared with the old version |
| A call to another system | What the person sees when it is slow and when it does not answer |

Measure more than once, in the same environment, and give the numbers. One slow answer proves nothing.
