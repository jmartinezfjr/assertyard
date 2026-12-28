# Technical decisions

## Vercel and Postgres instead of Azure App Service and Azure SQL

The free App Service plan stops the site when it reaches 60 CPU minutes in a day. This site exists to receive automated tests, so that would happen at the worst moment. Postgres also runs in memory through PGlite, so nobody needs Docker to run the project.

The free Vercel plan has limits too: 1 million function calls and 4 CPU hours a month, shared by every project in the account. That is why the API has request limits.

## A workspace for each visitor

With shared data, two people testing at the same time would break each other's tests. Each visitor and each test gets a separate workspace, which also removes the need to clean up after tests. A workspace is deleted two hours after its last use.

## The pipeline does not test the live site

The pipeline starts its own copy of the app and its own Postgres. Tests are faster, do not use the hosting quota, and find problems before the deploy. Only the smoke test uses the live site.

## No deploy token in GitHub

Vercel deploys `main` through its own GitHub connection. Branch protection lets only tested code reach `main`. This repository is public, so the fewer secrets it has, the better.

## A release comes after the smoke test

The number of a version is decided in the pull request, but the tag and the release are created only when the smoke test passes on the live site. A tag created at the merge could point to a version that never worked.

## The test history is a branch

A branch with two CSV files needs no other service, no password and no account to read, and Git shows who added each row. Only one workflow writes to it. That workflow always runs the code of `main`, so a pull request cannot use its permission.

## Known defects are not in the app

A setting that turns defects on would put broken code in the live site, one wrong value away from a visitor. Instead, the defects are a list of small changes to the code. Only the pipeline applies them, in a copy that is thrown away. A unit test fails when the code changes and a defect no longer fits.

They run after the merge and not in every pull request, because they need one machine for each defect.

## The QA board is part of the app

The board uses the header, the colours and the fields of the app, so the two always look the same. Its skills are files in `qa-board/`, and other projects can install them without the app.

The live site shows it to everyone, so a colleague can try it without this project. It needs no sign-in, because the page only shows files of this public repository and writes a command. Each person's own Claude does the work, on their computer. The test sessions stay there too, so the live page has none to list.

A copy of the project has no board on its live site until `QA_BOARD=on` is set.

## The owner's sign-in address is not in the code

The owner's data is permanent. The sign-in page exists only at an address set in `OWNER_KEY`. The protection comes from the long password and the limit on failed attempts. The hidden address only reduces noise.

## No personal data

Emails are generated and use `example.com`. Uploaded files stay in the browser. IP addresses are stored only as hashes, for the request limits, and are deleted after about two hours when somebody uses the site.
