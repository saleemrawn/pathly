# Pathly: Specification

Status: draft for review, 2026-12-29

## 1. Summary

Pathly is a web application that finds job postings from several sources, removes duplicates, ranks them against one person's background with reasons, and then supports each application through tailoring, tracking, interviews and offers.

It runs on the owner's own computer first. AI is optional: the app works without it, and each user can either connect their own AI agent or supply an API key. A public demo is hosted separately, later.

It serves three audiences:

- **The owner**, who uses it for a real job search.
- **Other job seekers**, who can run their own copy from the source code. Each copy serves one person.
- **Employers**, who open a public demo, understand the project in about two minutes, and may read the code. The owner is aiming for full-stack roles.

Job discovery is the standout feature. When effort has to be traded between areas, discovery gets it first.

### Goals

1. Show the owner no more than 10 new, well-matched jobs a day, each with a reason that can be checked.
2. Keep every application, its history and its next action in one place, replacing the current spreadsheet or Notion list.
3. Produce tailored application material that never claims anything absent from the owner's profile.
4. Give employers an instant demo that needs no sign-up.
5. Cost nothing to run locally without AI, and stay within $10 a month in total once the demo is hosted.
6. Remain useful with no AI at all, and work with an AI agent the user already has.

### Not in this version

- Several users sharing one installation, or user accounts
- A private hosted copy; this could follow later and would need sign-in
- Scraping LinkedIn or Indeed, whose terms prohibit it
- Submitting applications automatically
- Reading or sending email, email digests, push alerts, and calendar feeds
- Importing the existing spreadsheet or Notion list; the owner chose to start fresh
- Learning from save and dismiss actions (they are recorded, so this can be added later)
- A native mobile app

## 2. Decisions

| Topic                                                                                                                                       | Decision                                                                                                 | Decided by               |
| ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------ |
| Name                                                                                                                                        | Pathly                                                                                                   | Owner                    |
| Purpose                                                                                                                                     | Portfolio project, also used for the owner's own search                                                  | Owner                    |
| Sources                                                                                                                                     | Company boards, aggregator API, remote and niche feeds, add by link or paste                             | Owner                    |
| Location                                                                                                                                    | Remote and local roles; places are a profile setting                                                     | Owner                    |
| Ranking                                                                                                                                     | Hard filters first, then AI scoring with explanations                                                    | Owner                    |
| Delivery                                                                                                                                    | In-app inbox, up to 10 new matches a day                                                                 | Owner                    |
| Where it runs                                                                                                                               | On the owner's computer first                                                                            | Owner                    |
| Other users                                                                                                                                 | Each person runs their own copy; no shared installation or accounts                                      | Owner                    |
| AI                                                                                                                                          | Optional; users can connect their own agent                                                              | Owner                    |
| Profile                                                                                                                                     | Upload a CV, then correct the extracted data                                                             | Owner                    |
| Status tracking                                                                                                                             | Manual, with reminders                                                                                   | Owner                    |
| Documents                                                                                                                                   | CVs and cover letters export to PDF, DOCX, ODT and Markdown                                              | Owner                    |
| Cover letters                                                                                                                               | Tailored to the posting and CV, using relevant keywords and natural writing based on the humanizer skill | Owner                    |
| Demo                                                                                                                                        | One click, sample data, prepared AI results                                                              | Owner                    |
| First public release                                                                                                                        | All four areas                                                                                           | Owner                    |
| Layout                                                                                                                                      | Desktop first, usable on a phone                                                                         | Owner                    |
| Stack                                                                                                                                       | React frontend and Node API, both TypeScript                                                             | Owner                    |
| Database access                                                                                                                             | Prisma ORM instead of Drizzle; version 7 is proposed                                                     | Owner                    |
| Navigation (section 3.5), connecting agents through MCP, API key as a second option, libraries, demo hosting, AI models, default thresholds | As described below                                                                                       | Proposed; open to change |

## 3. Main flows

### 3.1 Set up a profile

1. The owner opens the app and uploads a CV (PDF or DOCX, up to 5 MB), or fills in a form.
2. AI extracts work history, achievements, skills, education and links.
3. The owner corrects the result. Nothing is used for matching until they confirm it.
4. The owner sets search preferences: job titles, experience level, places, remote eligibility, time zones, minimum salary and currency, work authorisation, required and excluded keywords, and excluded companies.

The confirmed profile is the only source of facts about the owner. The uploaded file is deleted after extraction. Without AI, the app shows the CV's text beside the form for copying.

### 3.2 Review new matches

1. Twice a day while it is running, the app fetches postings, merges duplicates, filters and scores them.
2. The inbox shows up to 10 new matches, best first. Each has a score, the main reasons for and against, salary if stated, location, source and age.
3. The owner saves or dismisses each one by mouse or keyboard. A dismissal can carry a reason: wrong level, wrong skills, location, salary, company, or other.
4. Saving a job creates an application in the tracker.

An "All postings" view lists everything collected, including filtered jobs and the rule that removed each one, so a filter that is too strict can be noticed and fixed.

### 3.3 Apply

1. From a saved job, the owner opens the gap analysis.
2. They generate a tailored CV and review the changes one at a time.
3. They draft a cover letter and reuse saved answers for form questions.
4. They export the documents as PDF, DOCX, ODT or Markdown, apply on the employer's site, and mark the job as applied. The app records which versions were used.

### 3.4 Follow through

1. The home page lists what needs attention today: follow-ups due, interviews coming up, and applications that have gone quiet.
2. The owner records interview rounds and generates a prep sheet for each.
3. Offers are compared side by side.

### 3.5 Navigation

On a desktop, a sidebar on the left lists the main pages:

| Group                 | Page         | Contents                                                                                                                        | First feature |
| --------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Daily                 | Home         | Follow-ups due, interviews coming up, applications that have gone quiet                                                         | 1.1           |
| Daily                 | Inbox        | New matches, with a count in the menu                                                                                           | 1.12          |
| Daily                 | Applications | Board, table and offer comparison                                                                                               | 1.3           |
| Discovery             | All postings | Everything collected, including filtered jobs and the rule that removed each one                                                | 1.2           |
| Discovery             | Sources      | Followed companies, feeds, last runs and errors                                                                                 | 1.9           |
| Your material         | Profile      | Work history, achievements, skills and search preferences                                                                       | 1.7           |
| Your material         | Documents    | General CVs and saved answers                                                                                                   | 3.2           |
| Bottom of the sidebar | Settings     | AI option, agent connections, AI models, budget and spending, inbox threshold and daily limit, date of the last backup, delete all data | 1.6           |

- **Add job** is a button at the top of the sidebar, available from every page.
- An application's timeline, gap analysis, tailored documents, interviews, prep sheets and offer details are sections of that application's page, not menu items.
- On a phone, a bottom bar shows Home, Inbox, Applications, All postings and More. More opens the remaining pages, and Add job stays within reach on every page.
- "How it works" and the link to the tour appear only in the demo.
- A page joins the menu when its first feature is built, so the menu never contains dead links.

## 4. Job discovery

### 4.1 Sources

Each source is an adapter with one job: fetch postings and return them in the common format. Adding a source must not require changes elsewhere.

| Source                      | Access                                   | Notes                                                                                                             |
| --------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Greenhouse                  | Public job board API, no key for reading | Full descriptions with `content=true`                                                                             |
| Lever                       | Public postings API; separate EU address | Paged with `skip` and `limit`                                                                                     |
| Ashby                       | Public job posting API                   | Can include pay with `includeCompensation=true`                                                                   |
| Adzuna                      | API key                                  | Shortened descriptions only. Each user supplies their own key. Must show the Adzuna label                         |
| Remotive                    | Public API                               | At most 4 requests a day; postings are 24 hours late; must name and link to Remotive                              |
| Remote OK                   | Public API                               | Must name and link to Remote OK with a normal (followed) link; its logo may not be used                           |
| Hacker News "Who is hiring" | Public API                               | Free-form comments, so AI extracts the fields; checked daily in the first week of the month and weekly after that |
| Link or paste               | The owner                                | See 4.2                                                                                                           |

We Work Remotely is left out because its reuse terms could not be confirmed.

Rules for every adapter:

- Identify the app with a generic name that contains no personal details.
- Use timeouts, retry with increasing delays, and obey "too many requests" responses.
- One failing source must not stop the others.
- Record each run: start, end, postings found, new postings, and any error. A sources page shows this and warns after three failures in a row.
- Show the attribution each source requires wherever its postings appear.

**Following companies.** The owner pastes a careers page address from Greenhouse, Lever or Ashby. The app recognises the system, confirms the board exists, and starts following it.

**Connecting and disconnecting.** The Sources page controls what is fetched:

- Each source has an on/off switch. Turning a source off stops fetching from it but keeps its settings and followed companies.
- Each followed company can be unfollowed, which stops fetching its board.
- Adzuna shows whether a key was found, with a "Test connection" button. The key is added to the local settings file, never through the browser.
- Disconnecting deletes no postings. Those already collected are labelled "no longer updated" until the source is turned on or the company is followed again.

### 4.2 Adding a posting by hand

- A link to a supported hiring system is read through that system's API.
- For other links, the app fetches the page once and looks for standard `JobPosting` data embedded in it.
- If that fails, or the site prohibits automated reading (including LinkedIn and Indeed), the app asks the owner to paste the text, and AI extracts the fields.
- The owner checks the extracted fields before saving. Postings added this way skip the filters and are scored immediately.
- A job can also be entered in a form. Only its title and company are required.

### 4.3 Common format

Title, company, description, locations, work arrangement (remote, hybrid, on-site or unknown), remote eligibility, employment type, experience level, salary range with currency and period, date posted, apply link, source, and the source's own ID.

Missing information is stored as unknown and never guessed. A salary estimated by a source is labelled as an estimate.

### 4.4 Duplicates

1. The same source and source ID is the same posting, so it is updated.
2. Otherwise, compare normalised company, title and location. An exact match is merged.
3. If company matches and titles are similar, compare descriptions. High similarity is merged; borderline cases are kept apart and marked "possible duplicate".

A merged job keeps every source link. Details come from the best source, in this order: company board, added by hand, remote feed, aggregator. The owner can split a wrong merge, and the app must not repeat it.

### 4.5 Closed postings

If a posting disappears from two successful fetches in a row of a source that returns full lists, it is marked closed. Failed fetches do not count, and neither does a source that is turned off or a company that is no longer followed. For those, and for sources that do not return full lists, postings are marked stale after 30 days. Saved jobs are always kept with their description, because postings often vanish before the interview.

### 4.6 Filters

Filters run before any AI call: excluded companies and keywords, required keywords, job title, experience level, location and remote eligibility, work authorisation, minimum salary, and age (30 days by default).

A posting is removed only when it clearly breaks a rule. If the information is missing, the posting passes and the gap is shown.

### 4.7 Scoring

AI, whether built in or a connected agent, rates each remaining posting from 0 to 5 on four parts and must quote supporting text for each:

| Part                  | Default weight |
| --------------------- | -------------- |
| Skills and experience | 45%            |
| Experience level      | 25%            |
| Stated preferences    | 20%            |
| Industry or domain    | 10%            |

- Application code, not the AI, combines these into a score from 0 to 100, so weights can change without new AI calls.
- Code checks that each quote really appears in the posting or profile. A part with no valid quote is marked low confidence.
- Results are stored with the profile version, prompt version, and the model and effort level, or the agent, that produced them. A posting is scored again only if its content or the profile changes, or if the user accepts the offer to rescore after changing the scoring model, effort or agent.
- Built-in AI scores at most 40 postings a day, chosen by a simple keyword score. The rest wait for the next run.
- Without AI, or while postings wait for it, the keyword score is used and labelled "basic match".

**Inbox rule.** A match enters the inbox if it scores 70 or more, up to 10 a day. Extra matches wait for the next day and are ranked with that day's results. Basic matches are not comparable with AI scores, so they ignore the threshold and fill any remaining places, best first. The threshold and the daily limit are settings.

## 5. Tailoring

All output is an editable draft and is saved as a version. The same rules apply whether the text comes from built-in AI or a connected agent. Section 9.2 describes how each feature works without AI.

**Gap analysis.** Lists each requirement as met, partly met or not shown, with the matching profile item. "Not shown" invites the owner to add missing experience to the profile.

**Tailored CV.** The AI may choose, reorder and reword existing profile items. It may not add employers, titles, dates, numbers, skills or qualifications.

- Each bullet must refer to the profile items it came from.
- Code rejects a bullet with no valid reference, or with a number, employer or listed skill missing from those items.
- Code cannot catch every exaggeration, so each change appears beside the original and is included only when the owner approves it.
- The posting's own terms are used where the profile supports them, such as "PostgreSQL" instead of "SQL databases".

The owner can also build and export a general CV that is not tied to a job.

**Cover letter.** AI writes a letter of up to 300 words from the posting, the CV chosen for that application (or the confirmed profile if there is none), and an optional note from the owner, such as why the company appeals to them. It is made in three stages:

1. **Keywords.** The app lists the posting's important skills and terms and marks which ones the profile supports. The owner can change the selection. Unsupported terms are shown as gaps and are never claimed in the letter.
2. **Draft.** The letter connects the main requirements to specific experience and uses the selected keywords where they fit naturally. It does not aim for a keyword count or repeat terms for effect. Factual claims follow the same reference rules as the CV.
3. **Natural writing.** A second pass removes common signs of AI writing, following the rules of the open-source humanizer skill. These include staged contrasts, stock phrases, inflated claims, forced groups of three and overused dashes. The owner can supply a sample of their own writing, and the letter then follows its tone and rhythm.

After the second pass, code checks the facts again, lists the keywords used, and points out any remaining stock phrases or dashes. The owner can edit the letter and rerun one paragraph without changing the rest. The aim is a letter that reads well and sounds like the owner; the app makes no promise about the results of AI detection tools.

The humanizer rules are MIT-licensed. The app includes a shortened version suited to letters, with the author's copyright and licence notice. Connected agents receive the same rules with the task, and may use their own copy of the skill as well.

**Export.** CVs and cover letters can be exported in four formats:

| Format   | Intended use                                    | Requirements                                           |
| -------- | ----------------------------------------------- | ------------------------------------------------------ |
| PDF      | Sending to employers                            | Single column, selectable text, one well-made template |
| DOCX     | Employers who ask for Word, and further editing | Real headings and lists, so it stays easy to edit      |
| ODT      | LibreOffice and similar programs                | The same structure as DOCX                             |
| Markdown | Plain text, reuse and version control           | Clean headings and lists, no layout                    |

- All four are produced from the same saved version, so their content is identical. Spacing and page breaks may differ slightly, and the PDF is the reference for appearance.
- Export works without AI. Contact details are added at this point, on the owner's computer.
- File names include the owner's name, document type and company, and can be edited before saving.

**Saved answers.** A searchable library of answers to common questions, with tags. The AI can adapt one to a job; the original stays unchanged.

## 6. Tracking

### 6.1 Stages

Saved → Preparing → Applied → Interviewing → Offer → Accepted

An application can move to any stage, forwards or backwards. It can also be closed from any stage as Rejected, Withdrawn or No response. A closed application keeps its stage, and returns to it when reopened.

An application that never left Saved can be removed, for a job saved by mistake; the posting stays. Any other application has a history, so it can only be closed. Deleting a job also hides its application.

The tracker has a board, which opens first, and a sortable table. The board shows open applications only, with a column for each stage and the latest change first. Its cards can be moved by dragging, with Shift and the left or right arrow, or from a menu, which can also close the application. A card moves at once, and returns with an explanation if the change could not be saved.

The table starts with open applications, and can show closed ones or all of them. Accepted applications count as open. Each application has a timeline of stage changes, notes, documents, contacts, interviews and follow-ups. History is added to, never overwritten; the date of an event can be corrected.

### 6.2 Reminders

| Situation                      | Prompt                                      | Default |
| ------------------------------ | ------------------------------------------- | ------- |
| Saved but not applied          | Apply or drop it                            | 5 days  |
| Saved posting has closed       | Check whether it is still possible to apply | At once |
| Applied, nothing since         | Follow up                                   | 7 days  |
| Applied, still nothing         | Close as No response?                       | 21 days |
| Interview finished, no outcome | Follow up                                   | 5 days  |

Reminders can be snoozed, completed or changed, and the owner can add their own. The app never changes a stage without the owner. Reminders are calculated when the page loads, so no background process is needed.

## 7. Interviews and offers

**Rounds.** Date, time zone, type, format, people met, notes, questions asked, the owner's own rating, and outcome.

**Prep sheet.** Based on the saved posting, the profile and notes from earlier rounds: likely questions, the owner's most relevant experiences for each, weak spots to prepare for, and questions to ask. It does not present facts about the company beyond the posting and the owner's notes.

**Offers.** Base salary, bonus, equity, benefits, leave, location, start date and reply deadline, plus the owner's 1 to 5 ratings for factors they choose and weight. Amounts keep their original currency; the owner enters an exchange rate to compare across currencies. Equity is shown separately and is not added to yearly pay.

## 8. Public demo

- "Try the demo" opens a private sandbox with no sign-up. Changes are visible only to that visitor.
- The sandbox contains a fictional job seeker, companies, postings, applications in every stage, interviews and two offers. **No real postings or owner data are used**, both for privacy and because source terms restrict republishing.
- AI results are prepared in advance and labelled as such. The demo makes no AI calls and contacts no job sources.
- A short, skippable tour covers the inbox, a score explanation, a CV change and the tracker.
- The demo server runs in a separate demo mode, with AI, agent connections and job fetching switched off. It never holds the owner's data.
- A sandbox is deleted after 24 hours. Creation is rate limited, with at most 200 at once.
- A "How it works" page explains the design and links to the source code.

## 9. Architecture

One repository with three packages:

- `apps/web`: React and Vite, with TanStack Query, React Router, Tailwind CSS, Lucide icons and Pragmatic Drag and Drop
- `apps/api`: Express 5, plus the scheduled fetch and scoring jobs
- `packages/shared`: types and Zod validation used by both

The code is organised by feature, following the owner's earlier project, odin:

- In `api`, each feature has its own folder under `features/`. Routes, controller (HTTP only), service (rules and database queries) and tests are separate files in it.
- In `web`, each feature's pages, components and API calls sit together under `features/`.
- Code used by several features goes in `core/` in `api` and `shared/` in `web`. It never imports from a feature.
- A feature uses another only through that feature's `index.ts`. ESLint enforces this rule and the one above.

Data is in PostgreSQL, accessed through Prisma ORM 7. Documents are exported with React PDF (PDF), `docx` (DOCX) and `odf-kit` (ODT); Markdown is written directly. None of these needs a browser or an office program. `odf-kit` is a young library, so its output is tested early. The app requires Node.js 22.12 or later, which covers both Prisma and `odf-kit`.

Prisma is pinned to version 7 because version 8 became stable only on 2026-12-22 and does not yet have everything version 7 offers. Version 7 is supported until 2028-06-22, so the upgrade can wait.

Tests use Vitest and Playwright. They empty the database they run against, so they use a separate one, set by `DATABASE_URL_TEST`. They refuse to start if it is missing, has the same name as the database in `DATABASE_URL`, or lacks the word "test" in its name, which protects the owner's real job search data.

### 9.1 Where it runs

**Local installation.** Docker Compose starts the app and a PostgreSQL database with one command. The app is then available in the browser at `http://localhost:4000`.

- Jobs can only be fetched while the app is running. On startup it fetches at once if the last run was more than 12 hours ago. Request limits set by sources are remembered across restarts.
- A database lock prevents two runs at once, and every job step is safe to repeat.
- The data exists only on this computer, so the app includes backup and restore commands and shows the date of the last backup.
- It cannot be opened from a phone. Phone layouts still matter for the demo and for any later hosted copy.

**Public demo**, added in step 5. The same code runs in demo mode on a Render web service with a Neon database.

| Item                                                          | Monthly cost                                                  |
| ------------------------------------------------------------- | ------------------------------------------------------------- |
| Local app without AI, or with the user's own agent            | $0 from this app; the agent's own plan or usage charges apply |
| Local app with an API key                                     | About $2.85, capped at $3 by default                          |
| Public demo: always-on Render service ($7) and Neon Free ($0) | $7                                                            |
| **Most the owner pays, with the demo and an API key**         | **$10**                                                       |

A custom domain would cost extra. Prices were checked on 2026-12-29. Render's free service takes about a minute to wake, which would spoil a one-click demo. Neon Free allows 100 compute hours a month and sleeps after 5 idle minutes, so in demo mode nothing may poll the database continuously, including the health check.

### 9.2 AI options

The user chooses one option in settings and can change it at any time. "No AI" is the default.

|                  | No AI                    | Connected agent                                                          | API key                                        |
| ---------------- | ------------------------ | ------------------------------------------------------------------------ | ---------------------------------------------- |
| What it is       | Rules and manual editing | An agent the user already runs, such as Claude Code, connects to the app | The app calls the Claude API itself            |
| When it works    | Always                   | When the user asks their agent to work                                   | Automatically after each fetch, and on request |
| Cost to the user | None                     | Whatever their agent costs                                               | Pay per use, with a cap                        |

What each feature does without AI:

| Feature                                | Without AI                                                     |
| -------------------------------------- | -------------------------------------------------------------- |
| CV import and pasted postings          | The user fills in the fields, with the original text alongside |
| Ranking                                | Filters and keyword score                                      |
| Hacker News                            | Comments matching the keywords, shown as written               |
| Gap analysis                           | A list of profile skills found in the posting                  |
| CV                                     | The user chooses, orders and edits profile items               |
| Letters, saved answers and prep sheets | Blank templates and search                                     |

### 9.3 Connected agents

The app includes a server for the Model Context Protocol (MCP), an open standard that lets AI agents use other programs. Any agent that supports MCP over HTTP can connect, whichever model it uses. The settings page creates an access token and shows the connection details.

The app cannot wake an agent. Work waits in a queue until the user tells their agent something like "score my new jobs" or "draft a CV for this application".

| The agent can                                                                    | The agent cannot                                         |
| -------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Read the profile without contact details, preferences, postings and applications | Read contact details, access tokens or API keys          |
| Submit scores, extracted fields, gap analyses, drafts and prep sheets            | Approve its own drafts or change confirmed profile facts |
| Suggest a stage change, note or reminder                                         | Change stages, delete anything or submit applications    |

- Submissions go through the same checks as built-in AI: required structure, quotes that exist, and references to real profile items. Rejections explain what to fix.
- Suggestions wait for the user's approval. Everything an agent submits is labelled with its name.
- The app supplies scoring and writing instructions with each task, so different agents follow the same rules.
- Tokens can be read-only, can be revoked, and are stored only in hashed form.
- The model and effort level are chosen in the agent, not in Pathly, because the agent makes the AI calls. The settings page explains this in place of the model settings in section 9.4, and suggests a level for each task, such as a small, fast model for scoring.
- For Claude Code, the app offers ready-made subagent files, one for scoring and one for writing, each with its own model and effort level. Users copy them and can change them. Files for other agents can be added later.
- An agent is asked to name the model it used. The app cannot verify the answer, so it is shown as "reported by the agent".
- **Risk to explain at setup:** postings are written by strangers and could contain text meant to mislead an agent. The app labels posting text as untrusted, but cannot control what else the agent is able to do. Users should not let it run unrelated commands without approval while it works on postings.

### 9.4 Built-in AI with an API key

| Task                             | Default model     | Default effort | Estimated use   | Monthly cost    |
| -------------------------------- | ----------------- | -------------- | --------------- | --------------- |
| Scoring                          | Claude Haiku 5.5  | Low            | 1,200 postings  | $1.02           |
| Hacker News extraction           | Claude Haiku 5.5  | Low            | 400 comments    | $0.09           |
| Gap analysis, CV and letter      | Claude Sonnet 5.6 | Medium         | 15 applications | $1.14           |
| Natural writing pass for letters | Claude Sonnet 5.6 | Medium         | 15 letters      | $0.35           |
| Prep sheets                      | Claude Sonnet 5.6 | Medium         | 5 rounds        | $0.25           |
| **Total**                        |                   |                |                 | **about $2.85** |

Assumptions, as input and output tokens: scoring 3,500 and 1,000; extraction 800 and 300; one application 8,000 and 6,000; one natural writing pass 4,000 and 1,500; one prep sheet 5,000 and 4,000. Prices per million tokens, input and output: Haiku $0.10 and $0.50; Sonnet $2 and $10. CV import and pasted postings add a few cents. The estimates do not allow for effort levels, which change how many output tokens are used. Replace them with measured use after the first week.

- The user can change the model and effort level for each task in settings. Only effort levels that the chosen model accepts are offered. Each choice shows its estimated monthly cost, and "Reset to defaults" restores the table above.
- Changing the scoring model or effort shows a warning that match quality was checked only with the defaults (section 11).
- Provider, model and effort are stored separately for each task. Effort may be empty, because not every model or provider has it.
- Using Claude Opus 5.6 for the writing tasks would bring the total to about $4.60, so the cap would need raising. That fits the $10 budget until the demo is hosted.
- Every response must match a defined structure. Refused, cut-off or invalid responses are handled as failures, retried once at most, and never shown as results.
- The app records the cost of each call and checks the budget before making one. The default cap is $3 a month, of which automatic scoring may use half, so it cannot block tailoring. Users should also set a spending limit with the provider.
- Names, email addresses, phone numbers and street addresses are removed from the profile before it is sent.
- The AI code sits behind one internal interface, so other providers or local models can be added later. Until then, their users can connect through an agent.

### 9.5 Main data

| Record                                      | Purpose                                                                                     |
| ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Workspace                                   | One in a local installation, one per visitor in the demo; every record below belongs to one |
| Profile, profile item, preferences          | The owner's facts and search settings; the profile is versioned                             |
| Source, followed company, source run        | What is fetched, and how it went                                                            |
| Posting                                     | One item from one source                                                                    |
| Job                                         | One real vacancy, made of one or more postings                                              |
| Match                                       | Filter result, part scores, quotes and versions                                             |
| Application, event, reminder                | Tracking and history                                                                        |
| Document version, saved answer              | Tailored CVs, letters and reusable answers                                                  |
| Contact, interview round, prep sheet, offer | Later stages                                                                                |
| AI call                                     | Purpose, provider, model, effort, tokens, cost and result                                   |
| Agent connection, agent submission          | Access tokens, and what each agent sent, with its approval status                           |

Jobs that were never saved are deleted 60 days after closing or going stale. A job that the owner deletes is hidden everywhere, but its record is kept. The app cannot restore it yet.

## 10. Security and privacy

- The local app has no sign-in and accepts connections only from the same computer. It rejects requests with an unexpected host or origin, so other websites open in the browser cannot reach it.
- Agent connections always need a token, even locally.
- Anyone who can use the owner's computer account can open the app. Hosting it privately must not happen until sign-in is added.
- Every database query is limited to one workspace. Automated tests try to read and change another workspace's data on every endpoint.
- Posting text is untrusted. Its HTML is cleaned before display. In AI requests it is marked as data, and those requests have no tools or ability to act.
- Fetching a pasted link is limited to public web addresses, checked again after each redirect, with size and time limits. This prevents access to internal systems.
- API keys are kept in a local settings file that Git ignores. They are never sent to the browser or to agents.
- Logs do not contain CV text, notes, contact details or AI prompts.
- The owner can permanently delete all of their data.

## 11. Quality requirements

- **Speed:** main pages are usable within 2 seconds on a normal broadband connection, and saving or dismissing a match feels immediate. The demo may be briefly slower while its database wakes.
- **Accessibility:** WCAG 2.2 AA; every flow works by keyboard, including the board.
- **Layout:** designed for 1280 px and wider. On a phone, reviewing the inbox, changing a stage and adding a note must work well.
- **Empty, loading and error states** are designed for every page.
- **Tests:** adapters run against saved sample responses; filters, merging, scoring and reminder rules have unit tests; the four main flows have browser tests both with and without AI; the demo and the agent connection, including what it must refuse, are tested too. All run on each change.

### Checking match quality

The owner labels 60 real postings as "would apply", "maybe" or "no", kept outside the public repository. Every change to the scoring prompt or to the default weights, model or effort is tested against them. Starting targets:

- At least 80% of "would apply" postings score 70 or more.
- At least 60% of postings scoring 70 or more are "would apply".
- No "would apply" posting is removed by a filter unless it breaks a stated rule.

The targets apply to built-in AI. The same test can be run through a connected agent, but results will vary with the agent.

## 12. Build order

The app is built one small feature at a time, and the owner reviews each one before the next begins. Features are grouped into five steps. Nothing is public until step 5 is complete, but the owner can use the app locally during step 1.

### How each feature is reviewed

1. **Agree:** before work starts, a short note says what the feature will and will not include.
2. **Build:** only that feature is built, with its tests. It must leave the app working.
3. **Hand over:** the builder explains how to try it, what was tested, and anything left out.
4. **Review:** the owner tries it and approves it or asks for changes.
5. **Record:** an approved feature is saved as its own Git commit and ticked off below. The next one starts only when the owner says so.

If a feature proves too big to review in one sitting, it is split. The order can change after any review. Every feature with a screen includes its empty, loading and error states, keyboard use and phone layout.

### Step 1: Usable core, with no AI

| Done | Feature                               | What the owner can check                                                                              |
| ---- | ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| ☑    | 1.1 App skeleton                      | One command starts the app; an empty home page opens in the browser, with a menu that lists only Home |
| ☑    | 1.2 Add a job by form                 | Enter a job, see it in "All postings", open it, edit it and delete it                                 |
| ☑    | 1.3 Applications and stages           | Save a job, move it through the stages, close and reopen it, sort the table                           |
| ☑    | 1.4 Board                             | Move cards by dragging, keyboard and menu                                                             |
| ☐    | 1.5 Timeline, notes and contacts      | See an application's history; add notes and people                                                    |
| ☐    | 1.6 Backup and restore                | Back up, change something, restore, and see the earlier data                                          |
| ☐    | 1.7 Profile form                      | Enter work history, achievements and skills; edit and confirm them                                    |
| ☐    | 1.8 Search preferences                | Set titles, places, salary, keywords and excluded companies                                           |
| ☐    | 1.9 Follow a Greenhouse company       | Paste a careers page address, press "Fetch now", see real postings, then unfollow it                  |
| ☐    | 1.10 Follow Lever and Ashby companies | The same, for the other two systems                                                                   |
| ☐    | 1.11 Filters                          | See which postings were removed and which rule removed each one                                       |
| ☐    | 1.12 Inbox                            | See up to 10 matches by keyword score; save or dismiss each with a reason                             |
| ☐    | 1.13 Automatic fetching               | New postings arrive twice a day, and on startup after a long gap                                      |
| ☐    | 1.14 Add by link or paste             | Paste a supported link, or paste text and fill in the fields beside it                                |

**Step complete when** the owner can find, save and track real jobs on their own computer, with no AI.

### Step 2: Smart discovery

| Done | Feature                         | What the owner can check                                                       |
| ---- | ------------------------------- | ------------------------------------------------------------------------------ |
| ☐    | 2.1 Duplicates                  | The same job from two sources appears once; a wrong merge can be split         |
| ☐    | 2.2 Remotive and Remote OK      | Remote postings appear with the required credit and link; turn any source off and on |
| ☐    | 2.3 Adzuna                      | With a key, the connection test passes and local postings appear with the Adzuna label |
| ☐    | 2.4 Hacker News                 | Comments matching the keywords appear as written                               |
| ☐    | 2.5 Closed and stale postings   | Postings that disappear are marked; saved jobs keep their description          |
| ☐    | 2.6 Sources page                | See each source's last run, results and errors                                 |
| ☐    | 2.7 Agent connection, read-only | Create a token, connect an agent, ask it about postings, then revoke the token |
| ☐    | 2.8 Scoring by agent            | Ask the agent to score jobs; see scores, reasons and quotes in the inbox       |
| ☐    | 2.9 API key and budget          | Add a key, see spending, and confirm that AI stops at the cap                  |
| ☐    | 2.10 Scoring by built-in AI     | New postings are scored after each fetch                                       |
| ☐    | 2.11 Match quality check        | Label 60 postings and see how well the scores agree                            |
| ☐    | 2.12 Model settings             | With an API key, change a task's model and effort and see the estimated cost change; with Claude Code, use the scoring file |
| ☐    | 2.13 CV import                  | Upload a CV and correct what was extracted                                     |
| ☐    | 2.14 Field extraction           | Fields are filled in from pasted text and Hacker News comments                 |

**Step complete when** match quality targets are met, an agent can score a day's postings, and a week of runs needs no manual repair.

### Step 3: Tailoring

Features 3.2, 3.3, 3.4 and 3.8 need no AI. The others work with a connected agent or an API key; of those, 3.1, 3.6 and 3.9 also have a version without AI, as described in section 9.2.

| Done | Feature                         | What the owner can check                                                                           |
| ---- | ------------------------------- | -------------------------------------------------------------------------------------------------- |
| ☐    | 3.1 Gap analysis                | See which requirements are met, partly met or not shown, with evidence                             |
| ☐    | 3.2 CV builder                  | Build a general CV or one for a job by choosing, ordering and editing profile items; keep versions |
| ☐    | 3.3 CV export: PDF and Markdown | Download both, and check the layout, selectable text and content                                   |
| ☐    | 3.4 CV export: DOCX and ODT     | Open and edit them in Word and LibreOffice                                                         |
| ☐    | 3.5 AI CV suggestions           | Approve or reject each change beside the original; invented facts are blocked                      |
| ☐    | 3.6 Cover letter draft          | Choose keywords, generate a letter for a real posting and edit it; use the Claude Code writing file |
| ☐    | 3.7 Natural writing pass        | Compare the letter before and after, with and without a writing sample                             |
| ☐    | 3.8 Cover letter export         | Download the letter in all four formats                                                            |
| ☐    | 3.9 Saved answers               | Search, reuse and adapt answers                                                                    |

**Step complete when** the owner has applied to a real job using only the app's documents.

### Step 4: Follow-through

| Done | Feature                     | What the owner can check                                                            |
| ---- | --------------------------- | ----------------------------------------------------------------------------------- |
| ☐    | 4.1 Reminders and home page | See what needs attention today; snooze, complete and add reminders                  |
| ☐    | 4.2 Agent suggestions       | Approve or reject a stage change, note or reminder suggested by an agent            |
| ☐    | 4.3 Interview rounds        | Record a round, the people met, notes and the outcome                               |
| ☐    | 4.4 Prep sheets             | Prepare for a round from the posting, profile and earlier notes, or from a template |
| ☐    | 4.5 Offers                  | Enter two offers, rate them and compare them side by side                           |
| ☐    | 4.6 Delete all data         | Erase everything after a clear warning                                              |

**Step complete when** an application can go from saved to accepted with its full history.

### Step 5: Public release

| Done | Feature                            | What the owner can check                                                     |
| ---- | ---------------------------------- | ---------------------------------------------------------------------------- |
| ☐    | 5.1 Demo mode                      | Run the demo locally with sample data; two browsers do not affect each other |
| ☐    | 5.2 Guided tour                    | Follow the tour, or skip it                                                  |
| ☐    | 5.3 "How it works" page and README | Install the app by following only the README                                 |
| ☐    | 5.4 Accessibility and phone check  | Read the results and see the fixes across the whole app                      |
| ☐    | 5.5 Security check                 | Read the results, including attempts to reach another visitor's data         |
| ☐    | 5.6 Hosted demo                    | Open the public link and complete the tour                                   |

**Step complete when** a person new to the project completes the demo tour without help, and another can install the app from the README.

## 13. Open questions and risks

| Item                                                                                                             | Why it matters                                                                                                                 | Plan                                                                               |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Adzuna's terms allow personal job search, but also require a commercial licence to show listings behind a login. | A local copy with no login, used for one person's search, appears to fit the first rule. A hosted copy with a login might not. | Use it locally with each user's own key. Ask Adzuna before any private hosting.    |
| Adzuna's country coverage and request limits are not confirmed.                                                  | It may not cover the owner's local market.                                                                                     | Check in the account at the start of step 2.                                       |
| Local roles may be scarce in company boards and remote feeds.                                                    | Without Adzuna, local coverage depends on followed companies and pasted links.                                                 | Review after two weeks of real use and look for a local source if needed.          |
| Greenhouse, Lever and Ashby do not publish limits for reading.                                                   | Following many companies could lead to blocking.                                                                               | Fetch each board twice a day, a few at a time, and start with up to 100 companies. |
| Postings are missed while the computer is off.                                                                   | Most stay open for weeks, but short-lived ones could be lost.                                                                  | Fetch on startup. Consider private hosting if this proves a problem.               |
| Agents differ in quality.                                                                                        | Scores from two agents may not be comparable.                                                                                  | Label who scored each job and offer to rescore after a change.                     |
| Hacker News API details were not confirmed while writing this.                                                   | It affects one adapter.                                                                                                        | Confirm at the start of step 2.                                                    |
| Showing everything at once delays the public release.                                                            | There is nothing to show employers until step 5.                                                                               | If the job search starts sooner, bring the demo forward to follow step 2.          |

## 14. References

- [Greenhouse Job Board API](https://docs.greenhouse.io/job-board.html)
- [Lever Postings API](https://github.com/lever/postings-api)
- [Ashby Job Posting API](https://developers.ashbyhq.com/docs/public-job-posting-api)
- [Adzuna terms of service](https://developer.adzuna.com/docs/terms_of_service) and [search documentation](https://developer.adzuna.com/docs/search)
- [Remotive API](https://github.com/remotive-com/remote-jobs-api)
- [Remote OK API](https://remoteok.com/api) (terms are in the first entry)
- [Render pricing](https://render.com/pricing) and [free tier limits](https://render.com/docs/free)
- [Neon pricing](https://neon.com/pricing)
- [Prisma ORM release status](https://www.prisma.io/docs/orm/release-status)
- [odf-kit](https://www.npmjs.com/package/odf-kit)
- [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), the basis of the humanizer skill
