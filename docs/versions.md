# Versions

Each delivery has a number, so a bug can say in which version it was found and in which one it was fixed. The live site shows its version at the bottom of every page and in `GET /api/v1/health`. The list is in [CHANGELOG.md](../CHANGELOG.md) and in the releases of this repository.

## When each number changes

| Part | When | Example |
|---|---|---|
| Major, `2.0.0` | Something that worked before stops working for a person or an API client | A field of the API is renamed |
| Minor, `1.1.0` | Something new that breaks nothing | A new page |
| Patch, `1.0.1` | A fix | A wrong total |

A change only in tests, documentation or the pipeline does not need a version. It is included in the notes of the next one when it matters to the reader.

## What the impact means

| Impact | Meaning |
|---|---|
| High | Changes a business rule, what a person does, the data or the compatibility of the API |
| Medium | Needs an action in the hosting, or changes sign-in and sessions |
| Low | Changes nothing that already worked |

## How a version is published

1. The pull request changes the number with `npm version <number> --no-git-tag-version` and adds the notes to `CHANGELOG.md`. A unit test fails when one of them is missing.
2. After the merge, Vercel deploys and the smoke test checks the live site.
3. When the smoke test passes, `.github/workflows/release.yml` creates the tag and the release with those notes.

So a release always means that the version was live and working. If the smoke test fails, there is no release.
