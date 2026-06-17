# Contributing

Contributions should keep the router local, deterministic, and easy to audit.

Before opening a PR:

```bash
npm run check
npm run privacy:scan
```

Rules:

- Add tests for every routing behavior change.
- Include negative prompts when adding action markers.
- Do not add private corpora, user transcripts, private tickets, local paths, emails, or secrets.
- Keep dangerous downroutes at zero on the included eval corpus.
- Prefer small, explainable rules over opaque behavior.

Public examples must be synthetic or clearly licensed.
