# Feature removal

A removal is the end of an item: a feature, a file, a setting, a key, a message, an interface or a
command. A rename or a replacement removes the old name.

## Question

Ask the user before the first change. Give the two options with their consequences:

- **Complete removal**: the item vanishes without a trace. No code handles it any more.
- **Backward compatibility**: the code still accepts the old item for a time.

A request that states one of the two options is the answer. Do not ask again.

## Complete removal

- Delete each trace of the item: code, tests, defaults, configuration keys, texts, documents, comments
  and examples.
- Do not detect, read, migrate, convert or reject the old item, e.g. an old file name or an old key.
  Do not log a message or a warning about it.
- Do not mention the removed item in a new comment, docstring or document.
- Before the commit, search the changed repositories for the name of the item. Remove each match.
  Keep only records of the past, e.g. a decision log, the entries of earlier versions in a changelog
  and the git history.

## Backward compatibility

Each compatibility measure is a design choice: the old names that stay, a warning, a migration, the
time until the complete removal. Get the confirmation of the user for each one.
