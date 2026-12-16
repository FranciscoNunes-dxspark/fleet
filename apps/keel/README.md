<p align="center"><img src="client/public/favicon.svg" width="128" alt="Keel"></p>

# Keel

A tech lead's console for Azure DevOps

A local Node.js app for a tech lead who works across several Azure DevOps projects and repos. It shows what needs you right now, such as reviews waiting on you, red pipelines, blocked work and stale PRs. You can act on most of it without opening Azure DevOps.

## Quick start

Keel lives in `apps/keel` of the [fleet repository](https://github.com/FranciscoNunes-dxspark/fleet), beside the family's terminal apps and the kit its terminal app shares with them (`packages/kit`). Everything below runs in `apps/keel` (Node 22 or later):

```bash
npm install             # here or at the repository's root: npm installs Keel as a workspace of the root
npm run dev:mock        # demo organization, no credentials needed
```

Open http://localhost:5173. Demo mode uses a fake in-memory organization. Votes, comments and state changes work, and they reset when the server restarts.

### Connect your organization

1. Copy `.env.example` to `.env`.
2. Set `AZDO_ORG_URL` (`https://dev.azure.com/<org>`, or your Azure DevOps Server collection URL).
3. Create a [personal access token](https://learn.microsoft.com/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate) with these scopes:

   | Scope | Why |
   |---|---|
   | Code: Read & write | List PRs and commits, vote, comment, add reviewers, auto-complete, abandon; read lock files for the advisory watch |
   | Work Items: Read & write | Queries, state/assignee/priority changes, comments, attachments |
   | Build: Read & execute | Pipeline health, re-run pipelines, YAML approval checks |
   | Release: Read, write, execute & manage | Classic releases: view, create, deploy, approve |
   | Project and Team: Read | Projects, teams, members, current sprint |
   | Identity: Read | Resolve who you are |
   | Graph: Read & manage (optional) | Only to take someone out of a team from the Team page |
   | Variable Groups: Read, Service Connections: Read, Agent Pools: Read (optional) | Only for the [security review](#azure-devops-security-review): without them it reviews the rest and says what it couldn't read |

   If you only want to look, give read-only scopes. Actions will then fail with a clear error.
4. Run `npm run dev`, then open **Settings** to choose projects, the teams you lead in each one (one or more), and which repos to watch.

### Run it day to day

```bash
npm run build
npm start               # serves UI + API on http://127.0.0.1:4280
```

## What's in it

Keel is laid out along **the Line**: the path a change takes, from planned to live. Its home page (`/`) shows six stations along a track: **Planned** (work items not started), **Building** (in progress or resolved), **In review** (open pull requests), **Merged** (changes merged and not deployed yet, per production target), **Deploying** (approvals waiting, deploys under way and red pipelines, which hold everything behind them up) and **Live** (the production monitors). Each station shows how much it holds and how much is stuck there: a P1 not started after two days, a blocked item or one with no update for five, a pull request with conflicts, rejected or open more than five days, changes waiting more than three days to ship, a red pipeline, an app down or degraded. A stage turns amber when a quarter of it is stuck and red from half (production on any one app), and the track into it turns with it: a moving track flows, a stuck one stands still. Under each station are its most stuck cards, with how long each has been there; a card opens in the details panel. Some can be acted on right from the card, where your role allows it: **Approve** or **Reject** a deployment waiting on you, **Approve** a pull request waiting on your review, **Set auto-complete** on an approved one, **Run again** a red pipeline on its branch, with the parameters the red run was given picked again, every option of each in view to change first (deciding and running ask first), and **What broke?** on a production app that's down or degraded (see [What broke production?](#what-broke-production)). Under the line, the delivery measures of the last 30 days, and the line over time: a row per stage, a bar per day, in the tone it had.

What counts as stuck follows **Settings → When to flag things** (a pull request is stale after N days, an item in progress with no update after N days, a P1 not started after N days, merged changes waiting to ship amber and then red after N days), and each project can set its own in its panel under **Projects** (empty uses the defaults). What's on the line is each project's requirement level, as its first team's backlog settings say (user stories or backlog items, and bugs where the process keeps them there), not tasks, features or epics.

**Since you last looked**, at the top of home when you come back: how many cards moved on (an item started), left the line (finished, merged, deployed), are new on it and are newly stuck, each a list; **Got it**, or leaving home, counts as looking (kept in this browser). The **Weekly summary** is a click away.

The server builds the line (`/api/line`) and keeps a day of it per person while Keel is open, for 120 days: each station shows its last 30 days as squares in their tone, and how many days in a row it has been red. When a stage turns red, Keel tells you like its other notifications (**A stage of the Line turning red**, in Settings → Notifications), and the notification opens that stage. Demo data starts with a month behind it.

The line of stations is the home page's alone; the other pages have the sidebar. A station opens its stage, whose tabs are its own cards (**Stuck first**, at `/line/review` and the like, with **Only what needs me** to fade the rest) and the pages below that look at it in depth:

| Stage | Its pages |
|---|---|
| **Planned** | Work items, Epics |
| **Building** | Board |
| **In review** | Pull requests, Commits, Release notes |
| **Merged** | Waiting to ship |
| **Deploying** | Pipelines (approvals waiting at the top; Releases and Flaky tests as its tabs) |
| **Live** | Monitors (Production), Platform totals |

The **sidebar** on the left holds the three views (Line, Desk, Control room), then every page grouped by what you're doing: Inbox and Weekly summary; Work (Work items, Board); Code and delivery (Pull requests, Waiting to ship, Pipelines, Production); People (Team, Insights), each with the count of what needs you there; and at its foot Settings, **Refresh from Azure DevOps**, when Keel last checked, and who you're signed in as. Its button beside Keel collapses it to icons (remembered in this browser). The top bar holds **Needs you** (it opens the Inbox; beside it, your approvals, reviews, production issues and red pipelines, each a shortcut to its stage), search (Ctrl+K) and the live status.

**Three views** of the same work sit side by side in the top bar:

- **Line** (`/`): where change is stuck, as above.
- **Desk** (`/desk`): what to do next, like a mail client. Queues on the left (**Act now**, Your reviews, Approvals, **Broken** for production and pipelines together, Pull requests, Work items, Team load, Everything), one list in the middle with every kind of entry, and the selected entry in full on the right, where you act on it: vote on a pull request, move a work item, approve or reject a deployment, read a pipeline run. From the keyboard, **j** and **k** (or the arrows) move and the right pane follows, **1**–**8** pick a queue, **s** snoozes for a day and **o** opens it in Azure DevOps or GitHub. Under 1100 pixels wide an entry opens in the details panel instead.
- **Control room** (`/control`): what's happening right now, made to stay open on a second screen or a TV (**Full screen**). The time, whether every service is up, and today's deploys, merges and failed runs; a tile per production service (state, response time, 24-hour uptime, the day's checks as a line with failures marked, its latest deploy or the one under way, and how many changes wait to ship to it), every pipeline's recent runs, red ones first, and down the side the last 24 hours: runs passing and failing, deploys reaching production, apps going down, failures rising after a deploy, approvals starting to wait and pull requests merging. It follows Keel's live updates; click anything to open it.

**On a phone** Keel has a frame of its own, without the sidebar: one row along the top (Keel, search, live status), on home the line pinned under it with every station's count, and the menu behind a round button in the bottom right corner (showing what needs you). The menu holds the Line, the Desk and the Control room, **All pages** (Work items, Board, Pull requests, Commits, Waiting to ship, Pipelines and Production, each with the stage it sits in), the pages beside the line (Inbox, Weekly summary, Team, Insights, Settings), **Refresh from Azure DevOps**, when Keel last checked, and who you're signed in as. Home lists the stages one under another, each with its three most stuck cards, and Team → On the line shows a card per person. Pull requests and Work items are cards too (a work item's card keeps its state and assignee menus), with their filters folded behind **Filters** (showing how many are on) and a sort menu inside it; Active | Closed and the work item views stay in view. The demo banner is one line, and **✕** puts it away.

**Going back closes panes**, on a phone or a computer: the browser's back button, or Android's back button or gesture, closes whatever is open over the page (the details panel, a pull request's changes, a confirmation, search, the phone's **More** menu), the newest first, instead of leaving the page. With nothing open, back goes to the page before as usual.

On a touch screen it behaves like an app rather than a web page. Pull down at the top of a page to refresh it from Azure DevOps (not on the Desk, whose panes scroll on their own). Tapping the tab you're already on scrolls back to the top, and from the top goes to that section's first page. The page doesn't bounce past its ends, a tap presses in what it touched, the frame (top bar, tabs, the line) isn't selected by a long press, and in landscape it keeps clear of the notch. Opening Keel from a notification or a home-screen shortcut reuses the window that's already open.

Scrolling down tucks the top bar away, the line moving up into its place, and scrolling back up brings it back. Swipe the details panel to the right to close it (a flick does too; let go early and it springs back). Each tab opens its page where you left it, or at its top the first time. Page descriptions are one line, the rest a tap away, and the tick marks under each page's title are left out. The Inbox's filters and Work items' views scroll sideways in one row, the Board shows one column at a time with the next peeking in and stops on each as you swipe, small buttons are 32px tall and the details panel's action bar 40px, and the install banner never covers an open panel.

What each page does:

| Page | For |
|---|---|
| **Inbox** | One ranked list across every tracked project. It covers PRs waiting on your vote (escalated after N hours), PRs with no reviewers, no approvals, rejections, conflicts or stale age, and approved PRs nobody merged. It also covers blocked items, unowned or unstarted P1 bugs, in-progress items with no updates, red default-branch pipelines, and overloaded teammates. You can snooze any entry for a day, 3 days or a week. On a wide screen the filters sit in a rail beside the list. From the keyboard, **j** and **k** move through the list, **↵** (or **o**) opens the entry and **s** snoozes it for a day. |
| **Weekly summary** | One week at a glance, for everyone (PMs included): work items finished (features and stories, bugs fixed), pull requests merged per repo, deploys to production per environment, and what's blocked right now. Step back week by week (up to 26 weeks); the week is in the address, so the link can be shared. **Copy as text** gives a plain-text version to paste into an email or chat. |
| **Pull requests** | All active PRs across repos, each with its **risk**, a number from 0 to 100 (green, amber from 30, red from 60; see [Pull request risk](#pull-request-risk)), which the list sorts by and the detail panel explains. **Closed** switches to the history: PRs completed or abandoned in the last 7, 30 or 90 days, newest first, with who closed them, how long they were open, the reviewers' votes and the outcome (filter by Completed or Abandoned, and by project, repo, author or text). The choice is in the address, so a link to it opens it. Filter by project, repo or author, or use the toggles: needs my review, mine, conflicts, stale, hide drafts. **Stacked pull requests** nest: one whose target branch is another active pull request's source branch, in the same repo (X → A on A → B), sits under that one, indented with ↳, at any depth, so the order they go in reads top to bottom. Pull requests into the same branch that no pull request brings in (A → B and C → B into `main`) stay side by side. The base says how many are stacked on it, and one whose base is filtered out stays at the top, saying **Builds on !…**. Its panel has a **Stack** section: what it builds on, down to the one into a branch no pull request brings in, and what's stacked on it, each opening in the panel. The detail panel renders the description and comments as Markdown, with @mentions resolved and screenshots loaded through the server. It shows the changed files as a folder tree, and each file opens its diff right there, inline (added and removed lines in colour; ↗ beside it opens it in Azure DevOps or GitHub). **View all changes**, or the ⤢ beside a file, opens the changes window over most of the screen: every changed file down the left, the chosen one's diff beside them, **Side by side** (the old version of each line beside its new one) or in **One column**, a choice the browser remembers. **j** and **k** go to the next and previous file, and **Esc** goes back to the panel. A commit's panel has the same. **Complete at a set time:** in **Complete…**, choose **At** and a date and time (up to 30 days ahead). Keel completes it then, as you, with the merge options you picked, if by then it is approved, its required checks have passed and it has no conflicts; otherwise it doesn't, and tells you why (a pop-up and a push notification, under "Votes on your pull requests"). Policies are never overridden, and a completion more than an hour late (the server was down) isn't done. The PR shows **Completes …** in the list and its panel, where you (or an Admin) can cancel it. It runs on the Keel server whether or not anyone has Keel open (schedules are kept in the data folder, `schedules.json`). The panel's bottom bar shows where the pull request is on its way, **Publish → Approval → Complete** (**Ready for review → Approval → Merge** on GitHub), and what the current step waits on: who still has to approve (required reviewers by name), a rejection or a reviewer waiting for the author, merge conflicts, blocking checks that haven't passed, or nothing ("ready to complete"). That step's button leads: **Publish draft** on a draft, **Approve** while it waits for approval (when you're a reviewer who hasn't approved), **Complete…** once approved; Complete stays there while it waits for approval, for when policies allow it. On GitHub, a branch that asks for no review skips Approval, your own pull request waits on someone else's review (GitHub doesn't take the author's), and reviewers are requested on GitHub itself: Keel's people are Azure DevOps', so it offers none there. **Merge conflicts** on an Azure DevOps pull request are listed in the panel, each file with what clashed (edited in both branches, deleted on one side…), and each can be resolved there, one by one, where your role lets you complete pull requests: **Keep** the source branch's side or the target's (for a file deleted on one side, keeping that side deletes it), or **Edit merged file…**, which opens the file merged three ways: what only one branch changed is already in, with a few of the lines both agree on around each place both branches changed. Each of those places shows the two branches' lines side by side, each line with a box to tick: keep any lines from either side (the source branch's go first; **⇅** puts the target's first), or take **All of** one branch, **Both** or **Neither**, and **Becomes** shows what the place turns into. It saves once every place is settled. **Edit as text** turns it into the whole file, with what's still unsettled between `<<<<<<<` (the source branch) and `>>>>>>>` (the target), and **Start from** either branch's whole file; it saves once no marker is left. Azure DevOps keeps each resolution and applies it in the pull request's merge, so the source branch itself isn't changed, and once the last one is resolved Keel runs the merge again. A rename or folder conflict is left to your computer or Azure DevOps (**Fix them on your computer** has the git commands), and GitHub doesn't list a pull request's conflicts at all. From the panel you can vote, comment, add reviewers (**Add me** adds you, on your own pull requests too), see policy checks and linked work items, publish drafts, set or cancel auto-complete, and abandon. |
| **New pull request** | From the Pull requests page, or **Create pull request** on a work item. Pick a repo and branches, with recently pushed branches listed first; the refresh button beside them picks up branches pushed since the page opened (keeping the ones you picked) and compares again. You see what would merge (commits ahead and behind, files changed) and a warning if a PR for those branches is already open. The repo's PR template fills the description if it has one (`.azuredevops/pull_request_template.md` and the other standard locations). Work items mentioned in the branch name or commits are suggested, and you can add reviewers (required or optional, and yourself with **Add me**), create it as a draft, or set auto-complete. **Suggested reviewers** are the teammates who committed in the same folders in the last 180 days, ranked down by the reviews they already owe, with why ("21 commits in 3 of these folders · last 4d ago · 4 reviews owed"); open pull requests show the same suggestions in their panel. |
| **Commits** | A tab of Pull requests. Commit history on the default branch of every tracked repo, newest first and grouped by day, for the last day to 90 days. Filter by project, repo, author or text, or pick one repo to see any of its branches. Commits link to the work items they mention (`#123`, `AB#123`) and to the pull request a merge commit came from. Click one for its whole message and the files it changed, each of which opens its diff inline. |
| **Work items** | Open items, with views for sprint, bugs, blocked, untouched for N days, unassigned and mine. You can change state and assignee inline. The detail panel lets you change priority, toggle the blocked tag, comment, and see the hierarchy and linked PRs. Its **Attachments** show pictures as thumbnails and every file as a download. **Add files** attaches more (up to 60 MB each, Azure DevOps' limit): pick them, drop them on the section, or paste a screenshot while the panel is open (it's named `screenshot-<date>-<time>.png`). |
| **Board** | Each team's real Azure DevOps boards (Backlog items, Features, Epics and custom levels such as Reported Issues), with the same columns, WIP limits, split Doing/Done columns and swimlanes. Shows open work plus anything finished recently, not tied to a sprint, with a toggle for the current sprint. Cards show their tags, each cut to 10 characters (the whole tag on hover). Dragging a card sets its board column and the state that column maps to. Boards hidden for a team in Azure DevOps are hidden here too. |
| **Epics** | A tab of Work items. Navigate epics, then features, then backlog items. Progress bars roll up from stories, PBIs and bugs, along with point totals and open-bug and blocked counts. Each open epic and feature has a **delivery forecast**: the date it's 85% likely to be done by, and when opened, its 50%, 85% and 95% dates with a what-if (see [Delivery forecast](#delivery-forecast)). Search across the whole tree, and click any item to open it. |
| **Pipelines** | Running pipelines first, then the rest grouped by their Azure DevOps folder. Each pipeline is judged on its repo's default branch, and PR validation runs are ignored. **Run on…** in a pipeline's panel starts a run now on any branch you pick (**Run**, there and on each pipeline in the list, uses its own, and asks first with the pipeline's parameters, every option of each, at their defaults, to change before it runs), and on a YAML pipeline with more than one stage lists the stages that run would have, all ticked (Azure DevOps' run preview expands the YAML on that branch with the parameters picked, templates and conditions applied, so a stage since removed doesn't show and one a parameter adds does; the list follows the branch and the parameters as you change them; where the preview fails, as for YAML that doesn't compile, they're the stages of the latest run on that branch): untick one to leave it out of the run, as Azure DevOps' own Stages to run does (at least one stays; GitHub workflows can't leave jobs out); and lists its **Parameters** as the pipeline's YAML has them on that branch (read again when you change the branch): every option of each one in view (radios, or a menu past eight), the default marked and picked, a tick for a boolean, a field for a number, text or an object, so you can pick any of them before it runs, as Azure DevOps' own run form does. They're Azure DevOps' runtime parameters (`parameters:` at the top of the pipeline's YAML file, in Azure Repos, GitHub or Bitbucket; steps, jobs and stages can't be set by hand and aren't listed) or a GitHub workflow's `workflow_dispatch` inputs (a choice lists its options). Only the ones you change go with the run; a value off the list is refused, naming the options, and one with no default must be filled in; **Run at…** in the same panel starts one run at a set time (up to 30 days ahead), as you, on the branch you pick (its own by default), with the same **Parameters** to set (checked when you schedule it, and again when it starts: a value the pipeline's YAML has dropped since makes it fail, naming the options; the scheduled run shows the ones you changed): the pipeline shows **Runs …** until then and is listed in a **Scheduled** group under Running or queued (soonest first, each run with who scheduled it and Cancel), and you get a pop-up and a push notification when it starts, or why it couldn't. A run more than an hour late (the server was down) isn't started. For runs that repeat, use a schedule in the pipeline itself. Shows a run strip, pass rate, failure streak, last green run, median duration (with ↑ or ↓ when this week's runs are 20% slower or faster than last week's), and re-run. Queued runs show too. Click a pipeline for its details: a chart of its latest run times, split into waiting for an agent and running, its typical wait for an agent, its latest runs (any branch), and for each run its stages, jobs and steps with durations, the failed steps' errors and last log lines, approvals it waits on, the commits it built and its test results (test results need the Test Management read scope on the token). A running run updates itself. |
| **Flaky tests** (Pipelines tab) | Tests that fail now and then on a pipeline's own branch and pass again without a fix: re-run on the same commit and passed, or failed at least twice with passes in between. Tests that have failed every run since they first did count as broken, not flaky. Ranked by how often they flip, with how often they failed, the error and the run where they last failed. Each pipeline's panel lists its own. Only failed runs' test results are read (the last 150, each once), and they need the Test Management (Read) scope on the token. |
| **Releases** (Pipelines tab) | Classic release pipelines, grouped by folder. Each stage shows its latest deployment (release, status, when, who) and anything deploying now. You can create a release from the latest artifacts, or deploy and redeploy any recent release to any stage. Stage approvals and gates still apply. Below them, the GitHub releases of tracked GitHub repos, with their downloadable files (see [GitHub](#github)). |
| **Approvals** | Pending classic release approvals and YAML environment checks, in one list at the top of Pipelines and in your Inbox. Each one that deploys to production shows its [go / no-go](#go--no-go-for-a-release) beside Approve. Approve or reject with an optional comment. Buttons only appear where Azure DevOps says you may decide. Declining isn't a failure: Azure DevOps marks a YAML run whose approval was declined as failed, and a classic stage as rejected, but Keel shows them as **declined** and leaves them out of pipeline health, pass rate and failure streaks, failure alerts, deploys and the DORA measures. A YAML run counts as declined when it wasn't approved, at an environment's approval check or a **Manual validation** task (rejected, or timed out), and nothing else in it failed: the job and stage a rejected validation fails don't count. Keel reads the newest failed runs' timelines to tell. |
| **Production** | Your production apps next to the deploys that change them. Monitors that need you come first (down, then degraded, then deploying), the rest in their order from Settings. **Compact** shows one row per monitor (state, response, 24h uptime, failure rate, a 24h response-time line and the last deploy) so many fit on one screen, and clicking a row opens its full card; **Detailed** shows every card. The choice follows your account. Each monitor checks a URL every minute (up or down, response time, uptime) and can read Application Insights every 5 minutes (failure rate, p95, exceptions, top failing operations) and, when the app records SQL, Postgres or MySQL calls as dependencies, the database too: calls, failing calls, p95, a 24h p95 chart and the slowest queries (also a line on its tile in the Control room). Failures are server errors (5xx); 404s, mostly bots and old links asking for pages that don't exist, are counted apart (with the most requested missing pages) and never make a monitor degraded, though a jump in them after a deploy is noted on its card. Link a monitor to the release stage or pipeline that deploys it: deploys appear on its charts, and Keel flags it when failures rise after one ("failures up from 0.4% to 6.4% since Release-65"). Outages and regressions go to the Inbox and notifications. While a deploy into the monitored environment is running, and for 10 minutes after it finishes (the app restarting), failed checks are expected: the monitor shows **Deploying** or **Just deployed** and nothing alerts. For a YAML pipeline, "running" means a stage of the run is deploying, timed from when that stage began (so a long wait for a Manual validation or approval before it doesn't count against it); a run that's waiting for someone isn't deploying, so an outage then alerts as usual. An outage that lasts beyond that alerts as usual, counted from when it began. Platform totals is its second tab. Click a deploy, or **See what changed** on a "failures up since …" warning, to see what it shipped since the previous successful deploy of that environment: the work items, each pull request with its commits, and the commits pushed without one. **File a bug** on an outage, failing requests or a regression opens a new bug filled in with the numbers, the top failing operations, the deploy and (for a regression) what it shipped, tagged `production` and linked to the work items that deploy delivered. **What broke?** on a monitor that's down or degraded opens its incident: the deploys just before, what they shipped and how risky it was, who approved them, a timeline and going back to the last good release (see [What broke production?](#what-broke-production)). |
| **Waiting to ship** (Production tab) | For each production environment, what's merged on its branch but not deployed yet: the commits since the last successful deploy, grouped into pull requests and the work items they mention. With a **Development branch** set on the monitor, it's instead what's on that branch and not yet on the production branch (being on the production branch counts as live). The branch is the **Production branch** set on the monitor in Settings → Production monitors when there is one; otherwise, for a pipeline, the branch its automatic runs use, and for a release, the one the deployed build came from (a release or hotfix branch too), else the repo's default; if that branch has since been deleted or renamed, the card says so and compares with the default (and if the default branch is missing too, it says it can't compare and asks you to check the repo's default branch). A change is a merged pull request (however many commits it brought) or a commit pushed without one, and the oldest change's wait is counted from when it was merged (over 7 days shows as a warning). Every production monitor is listed: one not linked to the stage or pipeline that deploys it says so, and monitors deployed by the same stage share one card. When production runs a commit the branch doesn't contain (deployed from another branch, or squash-merged releases), Keel says it can't compare instead of counting the branch's whole history. When it can't tell what production runs, the card says why: no deploy in 90 days, none succeeded, the deploys don't say which commit they shipped, or a pipeline's successful runs were all on another branch. While the next deploy is under way the card says so first: **Deploying now**, or **Waiting for approval** (a release stage's pre-deployment approval or gate, or a pipeline run's approval check), with the release or run and since when. Under the figures, its [go / no-go](#go--no-go-for-a-release): one verdict for the next deploy, with the reasons. When the newest deploy failed, it says **Last deploy failed** and which deploy production is still on. With auto-deploy on every merge, these are usually the only times anything is waiting. Under it, **Coming next** lists the open pull requests into that branch (closest to merging first: auto-complete set and approved, approved, in review, needing work, drafts), so each card shows the way from pull request to production. Answers "is my fix live?" and "what goes out with the next deploy?". |
| **Team** | Its first tab, **On the line**, is the Line person by person: a row each, with what they hold in Planned, Building and In review (the work items they're assigned, the pull requests they wrote) and how much of it is stuck, the reviews waiting on their vote, and the work nobody has at the end; most stuck first, one team at a time if you like. Click a cell for its cards. **Start standup** runs the daily standup from it, full screen (see [Standup mode](#standup-mode)). **Workload**, the second tab, has one section per team you picked in Settings, in every organization, with each member's in-progress items, sprint points, hours left, open PRs, reviews owed and oldest PR. Someone in two teams is in both sections, with the same numbers: they're the person's totals across everything you track. Counts link to filtered views. Only when no organization has a team picked does Keel take people from who authors PRs and owns work items (bots left out), under "Not in a team". A person is matched across organizations by sign-in name or email, so their GitHub pull requests and reviews count on their rows too (see [GitHub](#github)). **Hide** leaves someone off your Team page and its overload alerts (yours only; Azure DevOps doesn't change), with **Show** to bring them back. **Remove from team** takes them out of that section's team in Azure DevOps itself, which changes its board, sprint capacity and @mentions. They leave the page at once, even while Azure DevOps goes on listing them for a while (if it still does an hour later, they're back: Azure DevOps really has them in the team). It needs the token's Graph (Read & manage) scope and admin rights on the team or project, and isn't available on Azure DevOps Server. |
| **Insights** | Four tabs over the same period, **Security advisories** (see [Security advisories](#security-advisories)) and **Azure DevOps security** (see [Azure DevOps security review](#azure-devops-security-review)). **Delivery to production:** the four DORA measures (deploys per week, lead time from commit to production, failed deploys, time to recover after a failed deploy), each with its DORA performance band, a weekly deploy chart and a row per production environment. Production is what the production monitors are linked to, plus classic release stages named Production, Prod, PRD or Live. Lead time is measured over each environment's 30 most recent deploys. **DORA by project and team:** see [DORA metrics](#dora-metrics). **Code review and merging:** weekly merge throughput, median and 85th-percentile time to merge, open PR age, approvals given (review concentration), merges by author, and per-repo flow. **Work item flow:** for work items of every type (tasks, features and epics included), or one type picked from the list, cycle time from Activated Date to finished (median and 85th percentile, by type and as a distribution), items finished per week, and aging work in progress: each item in progress by how long since it started, against those percentiles, with the ones taking longer than usual listed. **Estimate against actual**, for teams that estimate in hours: story points read as hours, against the working hours each finished item took from its Activated Date to done (Monday to Friday, 9:00 to 17:00 in the server's time zone), overall, by estimate size, by person, and the items furthest over their estimate; within a quarter either way counts as on estimate, and items without points or an Activated Date are counted but not compared. **Sprint scope** (backlog items and bugs, not tasks) shows each team's running sprint: what it held at the end of its first day, what was added or taken out since (from the work items' history, WIQL `ASOF`), what came over unfinished from the previous sprint, and done against time gone. |
| **Release notes** (Pull requests tab) | Merged PRs in a date range (every organization), plus the work items they delivered, as Markdown grouped into features, fixes, and PRs by repo, to copy or download. For one deploy, **Copy release notes** on its panel gives exactly what it shipped. |

**Search (Ctrl+K, or ⌘K on a Mac)** opens a search box from anywhere: pages and their tabs, open pull requests, open work items, pipelines and repositories (each repo opens its commit history), plus New work item, New pull request and Refresh. Type a number (`#4107` or `4107`) to open any work item, closed ones too, or `!815` for a pull request. With nothing typed it shows what you opened recently (kept in this browser).

Thresholds, the blocked tag, auto-complete defaults and the refresh interval are set in **Settings**. Click a section's title to fold it away; folded sections stay folded in this browser, and a link to one (from Waiting to ship, say) opens it. Settings are saved to `data/settings.json`.

## In the terminal

`npm run cli` opens Keel in the terminal (or run `npm link` once, then `keel` from any folder). It works like Tiller and Trawl: titled panels, a prompt with slash commands, and Pinch the crab keeping an eye on things. `npm run cli:demo` (`keel --demo`) opens the demo organization, no credentials needed.

The terminal app also runs inside [Fleet](https://github.com/FranciscoNunes-dxspark/fleet/tree/main/apps/fleet), which keeps the family's apps in one terminal and switches between them with `ctrl+b` (`fleet keel --demo` opens the demo there).

It works in one of two ways: through your team's Keel, signed in with your Keel account, or straight with Azure DevOps, reading the same `.env` and data folder as the web app in local mode, so tracked projects, snoozes and settings are shared.

**Your team's Keel.** `keel login` signs in with your account on your team's Keel (keel.example.com, or `keel login <address>` for another), the way `gh auth login` does: it shows a code and opens `<address>/terminal` in your browser (a page of its own, like the sign-in screen, without the menu), where you sign in if you aren't already, type the code and choose **Allow**, after seeing which computer asked. The code has to be typed, not passed in the link, so nobody can send you a link that signs their terminal in as you, and it lasts 10 minutes. The terminal then gets its own token, saved in its `.env` (`KEEL_SERVER` and `KEEL_TOKEN`), and works through that Keel as you: your role, your Azure DevOps connection, your tracked projects and settings, with the server's live updates (the same event stream the browser listens to). It never sees your Azure DevOps token. **Settings → Your account → Terminals signed in** on the web lists each terminal with when it was last used, and signs any of them out. A terminal is also signed out after 90 days unused, when you change or reset your password, or when an Admin disables your account; the next start then asks you to sign in again. `keel logout` (or `/logout` inside) signs out and goes back to working straight with Azure DevOps. The first start asks which of the two you want.

**Straight with Azure DevOps.** With `AZDO_PAT` in `.env`, it uses that token. Without one, it uses your Azure CLI sign-in (`az login`), so no token is stored anywhere; your account needs access to the organization. `AZDO_AUTH=az` in `.env` does the same for the web server in local mode. GitHub owners added in Settings use `GITHUB_TOKEN`, or else your GitHub CLI sign-in (`gh auth login`); **o** opens their pull requests and runs on GitHub.
**Without a checkout.** Download the executable for your platform from [Releases](https://github.com/FranciscoNunes-dxspark/fleet/releases?q=keel-v&expanded=true): `keel-windows-x64.exe`, `keel-linux-x64` / `-arm64`, `keel-macos-arm64` / `-x64`. Keel's releases are tagged `keel-v…` in the fleet repository, beside the other apps'. **Settings → Terminal app** in the web app links to them, this computer's first, with the `keel login` command for that Keel. It's a single file with nothing else to install. Rename it to `keel` (`keel.exe`) and put it in a folder on your PATH. `SHA256SUMS.txt` lists each file's checksum. It keeps its `.env` and data folder in `.keel` in your home folder (`~/.keel/.env`, `~/.keel/data`), not beside the web app's; `keel --help` shows the path. The first time, it asks what to connect to: your team's Keel (its address, keel.example.com if you leave it empty, then the browser sign-in above), Azure DevOps directly (an organization, where a name like `contoso` is enough, and how to sign in: your Azure CLI sign-in, `az login`, with nothing stored, or a personal access token, typed unseen and saved in that `.env`), or the demo. A checkout without `AZDO_ORG_URL` or `KEEL_SERVER` in its `.env` asks the same. The builds aren't code-signed, so Windows SmartScreen may ask before the first run ("More info" → "Run anyway"), and on macOS you may need `xattr -d com.apple.quarantine keel-macos-arm64` once.

**Updates.** The downloaded executable keeps itself up to date, as Tiller does. Once a day at most, after it opens, it asks GitHub for the newest Keel release (tagged `keel-v…` in the fleet repository); if that's newer than yours, it downloads it in the background and puts it in place of the executable you ran, and the new version starts the next time you open Keel. The activity lines and the welcome box say how far it got. `/update` does the same at once: it asks GitHub now, whenever it last checked, and installs a newer release, even with the automatic checks turned off (from a checkout it says `git pull`).

- It asks GitHub's public API, and downloads from GitHub the same way. (With [gh](https://cli.github.com) signed in, it falls back to that, which is how a private fork's releases are seen.)
- The download must match the checksum published with the release (`SHA256SUMS.txt`), or nothing is replaced.
- On Windows a running program can't be overwritten, only renamed, so the old executable is moved aside (`keel.exe.old.<time>`) and deleted on a later start.
- If Keel can't write to the folder it's in (installed under Program Files, say), or anything else goes wrong, nothing changes: it says a new version is out, and why it couldn't install it, with the download link.
- Offline or without gh, it says nothing and tries again next time. Running from a checkout skips all of this; `git pull && npm install` updates that. `keel --version` says which version you have.
- The last answer is kept in the data folder (`update-check.json`). `KEEL_AUTO_UPDATE=0` in `.env` only tells you about new versions; `KEEL_CHECK_UPDATES=0` doesn't check at all.
- v0.1.0 doesn't update itself yet: download a later version once, and from then on it does.

**Releases.** `npm run build:cli` makes the executable for this machine in `release/` (`npm run build:cli -- --all` for every platform), with [Bun](https://bun.sh)'s `--compile`, fetched by npx. They're released automatically: a push to main that changes `apps/keel` (or the kit and the other files every app is built from) runs the fleet repository's Release workflow (`.github/workflows/release.yml` at its root), which runs the tests, builds every platform and publishes a release with the files, tagged `keel-v<version>`, creating the tag. The version is Keel's latest release with the patch number raised (keel-v0.1.28 → keel-v0.1.29), or `package.json`'s when that's higher, which is how to move to a new minor or major version. Nothing is committed back. "Run workflow" on the Actions tab releases Keel (or every app) by hand.

The first three tabs are the web app's three views of the same work: the **Line** (where Keel opens), the **Inbox** (the web app's Desk) and the **Control room**. The rest look at one kind of thing in depth. **1**–**9** pick a tab, **0** the tenth (Team; in Pull requests **0** clears your vote, so **tab** or a click gets there), and **tab** and **shift+tab** go round them. `/line`, `/desk` and `/control` open the three views too.

| Tab | For |
|---|---|
| **Line** | The path change takes, as the web app's Line: six stations across the top (Planned, Building, In review, Merged, Deploying, Live), each with how much it holds and how much is stuck there, in red or amber when it's jamming up, and the track between them as troubled as the stage it leads into. Under them, the selected stage's cards, most stuck first, each with how long it has been there; beside them, why it's there (merge conflicts, blocked, red three runs in a row, 24 changes waiting…). It opens on the most jammed station. **h**/**l** (or **←**/**→**) move between stations, **j**/**k** between cards. **↵** opens a card in its tab: a pull request in Pull requests, a work item in Work items, a pipeline in Pipelines, an approval in the Inbox, what waits to ship and what's live in Production. The slash commands act on the card's pull request or work item, as in their own tabs (`/approve`, `/state`…), and **o** opens it in the browser. |
| **Control room** | A live status wall, as the web app's: every production service with its state, response time, 24h uptime, latest deploy (or the one under way) and how many merged changes wait to ship to it, those that need you first; beside it, the last 24 hours, newest first: runs finishing, deploys reaching production, apps going down, failures rising after a deploy, approvals starting to wait and pull requests merging. **h**/**l** go between the two, **j**/**k** move. **↵** on a service shows it in full, as in Production; on an event, its pull request or pipeline in its tab, else the tab that has it. **S** opens Sonar on a service, as in Production. |
| **Inbox** | The web app's Desk: the same list as its Inbox, most urgent first. **↵** opens a pull request or pipeline in its own tab, and anything else in the browser. **s** snoozes for a day (`/snooze 2d`, `/snooze 1w`; `/unsnooze` brings them all back). On a deployment waiting on you, **a** approves it and **x** rejects it (both ask first). |
| **Pull requests** | Active pull requests in your tracked repos: waiting on your review, then yours, then everyone else's (**f** or `/show` narrows it). The number after each one's is its [risk](#pull-request-risk) (red high, amber medium, green low); the pane says it beside its state and lists the reasons under the reviewers, and **↵** has them near the top. **a** approves, **A** approves with suggestions, **w** waits for the author, **x** rejects (asks first), **0** clears your vote. **c** completes it with the merge options from Settings (asks first, and says so when it isn't approved yet). **m** turns auto-complete on or off. **↵** shows it in full: description, policies, reviewers, work items, files and recent comments. **d** picks one of its files and shows what changed in it, with the added and removed lines in colour (a binary or very large file says so). Images in them read as `[image: name]` (a pasted screenshot is an image the terminal can't show). **p** publishes a draft. The pane shows its steps (✓ Publish → ● Approval → ○ Complete) with what the current one waits on, and its hint leads with that step's key. `/comment <text>` comments. `/conflicts` lists its merge conflicts, numbered, and `/resolve <#> source` (or `target`) resolves one by keeping that branch's side of the file; editing a merged file by hand is the web app's. `/pr 817` jumps to one. **alt+y** copies it for [Splice](https://github.com/FranciscoNunes-dxspark/fleet/tree/main/apps/splice) (`/take pullrequest`), which shows what its branch adds to the one it goes into. |
| **Pipelines** | Failing pipelines first, then unstable, healthy and idle, with the selected one's latest runs. **n** runs it on its own branch (`/run <branch>` for another; `/run <branch> -<stage>` leaves a stage out, by its YAML or display name, any case, and the question before the run lists the stages it runs, as Azure DevOps' run preview gives them for that branch and those parameters; `/run <branch> name=value` sets a parameter, `name="two words"` with spaces, checked against its options; `/params [branch]` lists the pipeline's parameters, each with its type, its default and every option it takes, as its YAML has them on that branch), **c** cancels the run that's queued or running (asks first). **l** shows the run (the one running, else the latest) in full: its stages and jobs as a tree, the steps of any job that failed with their errors and the last 40 lines of their log, the test counts, any approval it waits on, and the commits it built. `/logs <number>` shows an older run. The viewer wraps long lines, so a log line or an error is never cut off. **alt+y** copies the latest run for Splice: when its failure names a file and line (a stack frame, an error's `path:line`), `/take file` there, which opens blame on that line; else `/take commit` of what it built. **alt+s**, on a pipeline that deploys (a production monitor is linked to it, or its name says deploy or release), copies `/take commit` of its latest run for Sonar, which finds the deployments that carry it. |
| **Work items** | Open work items in your tracked projects, with the web app's views: all open, current sprint, bugs, blocked, no update in N days, unassigned and yours (**f** goes round them, `/show <view>` picks one). In progress first, then resolved, then new, by priority. **s** moves one to another state of its type (picked from a list, or `/state <name>`), **i** takes it, `/assign <person>` (`me`, `nobody`) and `/unassign` change who has it, **b** tags it blocked or takes the tag off, `/priority 1`–`4` sets its priority, `/points 5` its story points (`/points none` clears them; the web page's Points box does the same), and `/comment <text>` comments. **↵** shows it in full: description, acceptance criteria, parent and children, pull requests, attachments and comments. Images in them read as `[image: name]` (a pasted screenshot is an image the terminal can't show). `/new <type> <title>` creates one in the selected work item's project, for its first team, in the current sprint or the backlog (it asks which). `/wi 4107` jumps to one, and **↵** on a work item in the Inbox opens it here. |
| **Production** | The production monitors of the web app's Production page, those that need you first (down, degraded, deploying, just deployed), each with its response time, 24h uptime and failure rate. Beside it: its issues (the same as on the web, such as "failures up since Release-65"), its latest deploys, and **Waiting to ship**: whether a deploy is under way or waiting for approval, how many changes are merged on its branch and not deployed yet (and how long the oldest has waited), and the open pull requests coming next. **↵** shows all of it, with every waiting pull request, commit and work item, what fails most, the database's calls, failures and slowest queries, and the missing pages asked for. **o** opens the site. **S** opens [Sonar](https://github.com/FranciscoNunes-dxspark/fleet/tree/main/apps/sonar), the Azure console, on the app behind the monitor's address, at its problems (`sonar --url … --problems`): in a new tab in Windows Terminal, else the command is copied for you to run. **alt+k** copies Sonar's `/compare-window <time>` at the deploy its "failures up since Release-65" issue names (else its latest deploy), to see what changed across it: exceptions, dependencies, failing operations (pick the app in Sonar first). **↵** on a production item in the Inbox comes here. Without a Keel server, the terminal app runs the monitors' checks itself while it's open (one process at a time does, as the web server's copies share them). Monitors are added and linked in the web app. |
| **Releases** | The classic release pipelines of the web app's Releases tab: those deploying or waiting for an approval first, then failing ones, each with its stages in a row (✓ ✗ ● by their latest deployment). Beside it: each stage's latest deployment (which release, how it went, when, and who or "automatically"), what's deploying there now, the approval it waits on with its instructions, and the recent releases stage by stage. **n** creates a release from the latest artifacts (asks first; `/release <description>`). **d** deploys or redeploys a recent release to a stage, picked from two lists (`/stage <name>`); approvals and gates on the stage still apply. **a** and **x** approve or reject what a stage waits on (both ask first; `/deploy` and `/stop` with a comment). **↵** shows every stage and release. Below the release pipelines, the tracked GitHub repos with releases (the one released most lately first): each with its latest release, how many files it has and when, and any newer pre-release; beside it, its recent releases with their files, sizes and downloads. **D** downloads a file, picked from two lists (the release, then the file), in your browser; **↵** lists every file with its download link, and **o** opens the repo's releases on GitHub. |
| **Board** | A team's real Azure DevOps board, as the web app's Board page: its columns side by side with their WIP limits (a split column counts only what's still Doing), each card two lines (number and title; who has it, points, tasks done, swimlane, Done, blocked, and its tags, each cut to 10 characters). Open work and anything finished in the last 14 days, or **f** for the current sprint. **h**/**l** move between columns (more than fit scroll in, with arrows saying how many more) and **j**/**k** between cards. **>** and **<** move a card to the next or previous column that takes it, saving its board column and the state that column maps to for its type, as dragging it on the web does, and the cursor goes with it; **m** picks the column from a list. **space** marks a card Done in a split column, or Doing again. **↵**, **s**, **i**, **b** and the work item commands work as in Work items. **t** picks another team, **v** another of its boards (Stories, Features, Epics, custom levels). A team with no board configured gets a column per state category. When no tracked project has a team (only GitHub owners are tracked, say), the tab says so. |
| **Team** | Who carries what, as the web app's Team page: everyone in your tracked projects' teams (less those hidden on the web), the ones flagged with too much on first (too much in progress, stale pull requests), each with their work in progress, sprint items and points, reviews waiting on them and pull requests. Beside it: their teams, flags and numbers, their open work items, their pull requests, and those waiting on their review. **↵** shows their work items in Work items, **p** their pull requests in Pull requests. |

`/summary` shows this week's summary, the web app's **Weekly summary** as the text its **Copy as text** gives (items finished, pull requests merged by repo, deploys to production per environment, and what's blocked now), ready to paste into an email or chat. `/summary last`, `/summary -3` (up to 26 weeks back) or `/summary 2026-10-06` show earlier weeks.

More of the web app's pages, as reports in the viewer:
- `/insights [days]`: the Insights page and **Delivery to production**. Pull requests merged and abandoned, how long they take from open to merged (half within, 85% within), how long what's open has waited, merges each week, and the same by repo, author and reviewer; then deploys a week, lead time, change failure rate and time to restore with their DORA bands, by environment. 30 days by default, up to 180 (delivery up to 90).
- `/dora [30|90] [project|team]`: **DORA by project and team** (see [DORA metrics](#dora-metrics)) for everything, or the project or team whose name you give (part of it is enough): each measure with its band, the change against the period before and how it was counted, then a line per project and team. 30 days by default. When the project's environment (`/env`, below) names one in its `keel` section, that is what counts as production.
- `/flaky`: the **Flaky tests** tab: tests that fail now and then on a pipeline's own branch and pass again without a fix, failing now first, with how often, the last failure and its error.
- `/closed [days]`: pull requests completed or abandoned in the last 7 days (or any number up to 90), newest first, with who closed them, how long they were open and the reviewers' votes.
- `/commits [repo] [days]`: the **Commits** tab: each tracked repo's default branch, newest first and by day, with the pull request and work items each one mentions. A repo name (or part of one) narrows it; 7 days by default, up to 90.
- `/totals`: **Platform totals**: each site's key figures first, then every area's, with the change since the fetch before.

`/security [project]` opens the [Azure DevOps security review](#azure-devops-security-review) of your tracked projects (or the one named, tracked or not) over the current tab, as Settings opens: a finding a row, worst first, with the selected one's where, why, fix and what was seen beside the list. **↵** shows it in full in the viewer (**esc** there comes back to the list, on the same finding), **o** opens the place to change it in Azure DevOps, `/find` narrows the list, and **esc** closes it. Each `/security` reads the projects' settings again.

Everywhere: **o** opens the selection in Azure DevOps, **/** opens the command prompt, `/find` filters the list (by its text, and by field: `who:tom`, `who:me` or `who:none` for unassigned, `type:bug`, `tag:`, `state:`, `project:`, `repo:`, `team:`, whichever the tab has), **F** builds that filter from the values in the list on screen, with how many have each, as the web app's dropdowns do (on the Board: who has the cards, their type, tag or state), **r** asks Azure DevOps again now, and **?** lists every key: the sections down the left, opening on the one for the tab you're in, **j**/**k** to pick another, and **/** to search them all (the slash commands too). While it's open it checks Azure DevOps every "refresh every" seconds from Settings, as the web app does, and says what changed (votes on your pull requests, your runs finishing, new things in the Inbox) in its activity lines. Warnings from Azure DevOps calls are under `/log`.

**Environments.** A project can name its environments (dev, staging, prod) once for every app of the family, in `.fleet/project.json` at its root (or a folder above the one Keel starts in); the one chosen is kept per project in the family's folder (`~/.family/env.json`), so choosing it in one app, or in Fleet, moves them all. `/env` says which one is chosen and what the others are; `/env <name>` chooses another. Keel reads its own `keel` section, `{ "environment": "<an Azure DevOps environment or release stage>" }`:

```json
{ "environments": { "dev": { "keel": { "environment": "QA" } }, "prod": { "prod": true, "keel": { "environment": "Production" } } } }
```

- What it names goes first: the production monitors linked to that stage (or named so) in Production, the release pipelines with that stage in Releases, and that stage in **d**'s list of stages.
- `/dora` counts it as production for this project, instead of the stages named like prod.
- The header shows the environment, and its stage. An environment marked `"prod": true` is drawn red there, and every frame is red while it's chosen. In it, anything Keel changes in production asks first, saying so ("prod is production. Approve Release-65 to Production?"): approving or rejecting a deployment (in the Inbox or Releases), deploying a release to a stage, creating a release, and running or cancelling a pipeline that deploys. With a stage named, only changes to that stage ask; without one, every deployment does.

While Fleet records a runbook, every slash command Keel's prompt runs (and each `family:v1:…` line it takes, as `/take …`) is kept for it, as in every app of the family.

**Settings.** **,** (or `/settings`) opens them over the current tab, and esc closes them. They're the web app's settings, in the same data folder, so a change shows in both. The sections are down the left, as in the **?** window, and the selected one's settings beside them: **tab** and **shift+tab** (or **h**/**l**, or a click) go to another.
- **Projects:** **space** tracks a project or stops tracking it, and **↵** opens a tracked one's repos, where **space** takes one in or out. Projects tracked when you opened Settings stay at the top while it's open, and `/find` narrows the list.
- **When to flag things:** the web app's thresholds, each one step up or down with **+** and **-**: when a review waiting on you is escalated, when a pull request with no approvals is flagged or called stale, when an in-progress item is stuck, how far back pipeline health looks, and when someone has too much in progress or too many reviews owed. Also the blocked tag (changed on the web) and how often Keel checks for changes.
- **Merging:** the merge type, deleting the source branch, and completing linked work items, used by **c** and auto-complete.
- **Organizations:** **x** removes an added one (asks first). `/addorg <address>` adds another Azure DevOps organization or a GitHub owner (`--github` for a GitHub Enterprise Server); it shows the next time you open Keel. Through your team's Keel, organizations are the server's, for everyone, so only Admins can add or remove them, and each person links their token for a new one on the web.
- **This computer:** the settings file, how you're signed in (through your team's Keel: which account, and where), the mouse on or off (`KEEL_MOUSE` in that `.env`), and **Family moods** on or off (`KEEL_FAMILY_MOODS`; see below). In the downloaded executable, **space** on Updates goes round install by itself, only tell, and don't check (`KEEL_AUTO_UPDATE` and `KEEL_CHECK_UPDATES` in that `.env`).

**The family.** Keel's terminal app is one of the fleet's apps, with Splice (git), Trawl (SQL), Sonar (Azure), Bosun (a project's processes), Hail (HTTP) and Wharf (containers). They never start each other: what one hands another is a line for the other's prompt, copied for you to paste there (inside Fleet, Fleet switches to that app and types it in), and said in the activity lines as "Copied for Splice: paste it into Splice's prompt". Nothing secret is ever in one. Keel hands over pull requests and runs (**alt+y** in Pull requests and Pipelines) and deploys (**alt+s** in Pipelines, **alt+k** in Production), as above, and takes what the others copy for it with `/take family:v1:…` (the `family:v1:…` part alone, pasted or typed at the prompt, does the same; `/take` on its own still takes the selected work item):

| What | What Keel does with it |
|---|---|
| A commit (Splice's **alt+y** in its graph) | Lists the pull requests that carry it (active ones, and those closed in the last 30 days, by their source and merge commits and their commits) and the runs of tracked pipelines that built it; picking one opens the pull request in its tab, or the run in full, or else in the browser. Through your team's Keel, the server needs to be as new as the terminal. |
| A pull request or a pipeline | Opens it in its tab (a pipeline's run in full when it names one), or in the browser when it isn't tracked here |

Anything else (an exception, a request, rows, a log line) is for another app, and Keel says which. A `/command` or a `family:v1:…` line pasted while a tab has the keys goes into the prompt, to run with **↵**.

Keel adds what it changes in Azure DevOps to the family's activity log in `~/.family` (`FAMILY_HOME` moves it): votes, publishing, completing and auto-complete, pipeline runs and cancels, approvals and rejections of deployments, releases created and deployed, and work items created, moved, assigned or tagged (what and where, never a comment). `/timeline` shows what every app did, newest first (`/timeline here`: what names the folder Keel was started in, and what names none); `/family` lists what that folder is to the others (its checkout for Splice, its processes for Bosun, `.http` files for Hail, databases for Trawl, never a password), and picking one copies its line; `/wiring` shows what it points at (addresses, hosts, ports and connection strings, by file, secrets masked).

Pinch tells the others how it feels: worried while a production monitor is down or for a while after a pipeline started failing, busy while Keel reads or acts, pleased for a while after your pull request merged, and otherwise watching. It reads theirs every 30 seconds, and when Twig, Glim, Ping, Squawk, Hoot or Bark has been worried, sad or happy in the last 15 minutes, Pinch says so once, above the activity lines ("Twig says: PR #12 merged"), until **esc**. **Family moods** in Settings (This computer) turns both off.

**Mouse.** A click on a tab opens it, on a row picks it, on the prompt or a suggestion types there; a double-click does what ↵ does, and the wheel scrolls the list or the viewer under the pointer (leaving the cursor where it was until a key moves it). Asking for the mouse stops the terminal selecting text by itself, so Keel does it: drag to select what's on screen, and it's copied when you let go (the system clipboard, or through the terminal over SSH); the bottom line says what was copied. Hold Shift while dragging for the terminal's own selection, or turn the mouse off in Settings. On Windows it needs the downloaded app, or Node 22.17 or later from a checkout. Everything still works from the keyboard. It's the same mouse support as Trawl's and Splice's.

Teams and area paths are still picked in the web app.

Not in the terminal yet: epics, new pull requests and release notes (**o** takes you to Azure DevOps, or use the web app). Its text is in English only.

### For Claude Code: `keel mcp`

`keel mcp` runs Keel as an [MCP](https://modelcontextprotocol.io) server on stdio, so Claude Code (or any MCP client) can see delivery the way Keel does: why a pull request is stuck, why a pipeline is red and the log lines where it broke, what goes out in the next deploy to production. Add it once:

```bash
claude mcp add keel -- keel mcp          # keel mcp --demo for the demo organization
```

It connects the way the terminal app does (through your team's Keel after `keel login`, or straight with Azure DevOps from the `.env`), sees the same tracked projects, and answers in the terminal app's words, as plain text. Every tool only reads: nothing it offers votes, merges, deploys or changes a work item.

| Tool | What it answers |
|---|---|
| `line` | The Line: each stage with how many cards it holds and how many are stuck, and its most stuck cards with why and for how long (`stage` for one stage) |
| `inbox` | The Inbox, ranked, with each item's reasons (`kind` for one kind) |
| `pull_requests` | Active pull requests, riskiest first, with their review state and risk score (`filter`, `mine`) |
| `pull_request` | One pull request in full: what it waits on, its risk with every reason, policies, reviewers, work items, files and comments (`id`, and `repo` for a closed one) |
| `pipelines` | Tracked pipelines, failing first, with pass rate, failures in a row and last green (`failing`, `filter`) |
| `pipeline_run` | One run in full: stages, jobs and steps, the failed steps' errors and last log lines, tests and commits (`pipeline`; `run` for a recent one, `failed` for the latest red one) |
| `waiting_to_ship` | Per production environment, what's merged and not deployed: pull requests, direct commits, the work items they deliver, any deploy under way |
| `production` | Production monitors, those that need you first; with `monitor`, one in full with what's failing most, its deploys and what's waiting to ship to it |
| `dora` | The four DORA measures against the period before, with how each was counted (`days`, `scope`, `production`) |
| `work_item` | One work item in full (`id`) |

## Pull request risk

Every active pull request gets a risk score from 0 to 100: the sum of the reasons below, capped at 100. It's **low** under 30, **medium** from 30 and **high** from 60. The list shows the number (on the web in its own column, and on a phone's card; in the terminal after the pull request's number), and the pull request's panel lists the reasons with the points each adds, biggest first. It's worked out on the Keel server, apart from the list (the first time takes a moment): a pull request's files are read once for each push to it, and its folders' history is the one **Suggested reviewers** reads.

| Reason | Points |
|---|---|
| **Size:** lines changed (added and removed), up to 50 / 200 / 500 / 1000 / more | 0 / 5 / 10 / 15 / 20 |
| **Size:** files changed, up to 5 / 15 / 40 / more (the larger of the two counts; only GitHub gives line counts, so Azure DevOps pull requests are sized by their files and say so) | 0 / 4 / 8 / 12 |
| **Churn:** each of its busiest folders (up to 4) with 10 or more commits in the last 30 days on the branch it goes into | 4 each, up to 12 |
| **Dependencies:** a lock file or manifest (`package.json`, `package-lock.json`, `yarn.lock`, `*.csproj`, `packages.lock.json`, `Directory.Packages.props`, `go.mod`, `requirements.txt`, `pom.xml`…) | 10 |
| **Infrastructure as code:** `*.tf`, `*.tfvars`, `*.bicep`, ARM templates (`azuredeploy*.json`, `*.arm.json`, `*.parameters.json`, JSON or YAML under `arm/`, `infra/`, `terraform/`…) | 12 |
| **Database migrations:** files under a `migrations` folder (`Migrations/`, `db/migrate/`, Flyway, Liquibase), `V1__name.sql`, any `.sql` | 12 |
| **CI and pipelines:** `azure-pipelines*.yml`, `.github/workflows/`, `.azuredevops/` YAML, YAML in `pipelines/` or `ci/`, `.gitlab-ci.yml`, `Jenkinsfile` | 8 |
| **Auth and security:** a path with `auth`, `security`, `identity`, `login`, `oauth`, `token`, `crypto`, `secret`, `password`, `permission`, `jwt`, `saml`, `csrf`, `cors` and the like as a word | 12 |
| **No tests:** source files changed and no test changed with them | 10 |
| **Code owners:** each required reviewer it waits on (code owners, or a group a branch policy adds), the author left out | 3 each, up to 9 |
| **New to these paths:** its author has no commits in any of the folders it changes in the last 180 days / in only some of them | 10 / 5 |

The weights are one table, `RISK_WEIGHTS` in `server/domain/risk.js`. Paths are judged by their names alone; a pull request whose files can't be read is scored on its reviewers and says so.

## Go / no-go for a release

Every production environment in **Waiting to ship**, and every pending approval that deploys to one (at the top of Pipelines and on the Desk), gets one verdict for what's about to go out: **Ready to ship** (green), **Look before shipping** (amber) or **Not ready to ship** (red), with the reasons under it. It sits next to **Approve** and never blocks the decision. It's read apart from the page (`/api/deploys/readiness`), so the page never waits for it, and kept for two minutes.

| Reason | Verdict |
|---|---|
| A production monitor of this environment is **down** right now | Red |
| A pipeline of the repo, or the one that deploys it, is **failing** on its branch | Red |
| A **critical** security advisory found in the repo since the [advisory watch](#security-advisories) first read it | Red |
| A production monitor is **degraded** right now | Amber |
| A pipeline is **unstable** on its branch (the latest run partly succeeded, or under 80% passed lately) | Amber |
| A new **high-severity** advisory in the repo | Amber |
| The **last deploy** to this environment didn't succeed | Amber |
| A merged pull request going out is **high risk** (60 or more, see [Pull request risk](#pull-request-risk)) | Amber |
| A work item going out is **not done**: not started or in progress (resolved counts as done) | Amber |
| **Flaky tests** on those pipelines (see Flaky tests) | Amber |

With none of these it's green, and says nothing stands in the way. Declined approvals count as nothing, as everywhere. The newest 15 merged pull requests of a batch are scored. When what's going out can't be read (no known deploy, a branch that can't be compared), only production, the pipelines, the advisories and flaky tests are judged, and the card says so. A classic release approval belongs to the environment of its release and stage (one after deployment has already deployed, so it gets none); a pipeline's approval check belongs to its pipeline's environment when the stage it waits at is named like production (Prod, Production, PRD, Live) or isn't known, so an approval for a QA stage isn't judged as production's. The rules are in `server/domain/readiness.js`.

## Delivery forecast

"When will this epic land?" gets dates and odds rather than a guess. On **Epics**, each open epic and feature shows the date it's 85% likely to be done by; open it to see all three:

| Odds | Means |
|---|---|
| **50%** | Half the simulated runs were done by this date: as likely early as late. |
| **85%** | 85 runs in 100 were done by then: the date to promise. |
| **95%** | 95 in 100: the cautious one. |

It's a Monte Carlo forecast over the project's real pace. Keel counts the backlog items (stories, PBIs, bugs: not tasks, features or epics, the same units as the progress bars) the project finished on each of the last 90 days, then runs 2,000 simulations of the work left: each simulated day finishes as many items as a day picked at random from that history. Quiet days and busy days come back as often as they really happened, weekends included, so the spread of dates shows how uneven the pace is. The work left is what the progress bar counts as not done.

It assumes the whole project's pace goes to this work. The **what-if** under the dates changes that, and the dates move as you change it:

- **Share of the team's pace**: 100%, 75%, 50% or 25%, for a team that works on other things too.
- **People added**: one to three more, each at the average pace per person over the history (the pace times people plus added, over the people who finished items in it).
- **Leave items out**: tick items that won't be part of this delivery.
- **Claude Code takes on**: a share of the items left (25%, 50%, 75% or all of them), and how much faster those go (1.5× to 5×). Only that share speeds up, since the rest still takes the team's time: half the items at twice the speed makes the work a third faster, not twice. It's an estimate you make, not something Keel measures. If the team already works with Claude Code, the past pace includes it, so count only what it would take on beyond that.

With less than 14 days of history or fewer than 5 items finished in it, Keel says there isn't enough to forecast rather than showing a date. The same goes when the work left is far beyond the pace (some runs wouldn't finish within ten years). The forecast is seeded by the item, so its dates hold still between visits until the work or the history changes. The pace comes from `/api/epics/pace`, loaded apart from the tree; the simulation runs in the browser.

## DORA metrics

**Insights → DORA by project and team** (and `/dora` in the terminal) shows the four DORA measures for everything, each tracked project and each team you lead, over the last 30 or 90 days (the 14-day range shows 30), against the same length of time before it: ▲ is better, ▼ worse. Each has its DORA performance band (elite, high, medium, low; the same bands as Delivery to production) and a line saying how it was counted, so you can check it.

- **Production** is, by default, the classic release stages named like Production, Prod, PRD or Live, plus what production monitors are linked to. **Production is** above the measures sets it instead: names, comma-separated (a release stage, or what a production monitor is linked to, by the monitor's name), saved with your settings (`dora.production`). In the terminal, the project's environment (`/env`) names it, when its `keel` section has an `environment`.
- **Deployment frequency:** successful production deploys, per week. A declined approval isn't a deploy.
- **Lead time for changes:** the median, over every change a successful deploy shipped (a merged pull request, or a commit pushed without one), from its first commit to that deploy. A pull request whose commits Keel can't read in time (more than 30 in one deploy) is timed from when it was opened, and the line says how many. The changes are the commits since the deploy before it; a deploy that doesn't say which commit it shipped has none. At most 60 deploys per environment are read.
- **Change failure rate:** of the successful deploys that shipped something new, those followed, within the failure window (24 hours by default; **A failure counts against a deploy within** sets 12 hours to a week) and before the next deploy that ships something new, by a failed deploy, a rollback (a successful deploy of something older than the one before: a lower release number, or a commit production already ran) or a hotfix pull request merged (a branch or title saying hotfix, into a `release/…` or `hotfix/…` branch or the branch production deploys from).
- **Time to restore:** the median, from a failure to the next successful production deploy: from the first of a run of failed deploys, from the deploy a rollback undid to the rollback, and from a hotfix pull request's opening to the deploy after it merged. Failures not restored yet are counted apart.
- **Per team:** a deploy is a team's when it shipped a change by one of its members (by their pull requests, or by a commit's email); lead time counts only their changes, and a failure counts against the team when the deploy before it was theirs. A project's are all its environments' deploys.

## Production monitoring

Set it up in **Settings → Production monitors**:

- **URL to check:** your app's home page or a health endpoint. It's checked every minute from the Keel server . Only public addresses are allowed. Set `MONITOR_ALLOW_PRIVATE=1` if you really mean to monitor internal endpoints.
- **Host-ready probe (optional):** a second check beside the URL's health check, for a host that can fall back to an older app and keep answering 200. The health check carries on as before (every minute, redirects followed, a platform envelope read); the probe asks its own **Probe path** on the same site (`/__host/ready`), with no credentials, never following a redirect, waiting up to 30 seconds, and passes only on status 200 and a body exactly equal to the **Expected body** (for example `ready`, `text/plain`), so a 200 with a not-found page fails. It checks every 5 minutes. One failure is a warning; **Alert after** failures in a row (2 by default, about 10 minutes, since a release or restart takes a host down for a short while) mark the monitor **down**, and the first pass clears it. If the health check is already down the alert is that one, with the probe's reason added. **Which app answers** (optional) asks a second path, without redirects, and the response must carry the header with the value given, such as `X-FootballISM-Served-By: net10-host` on `/Account/Login`; a legacy app doesn't send it. **When it fires** (optional) is a note added to the down alert, for whoever gets it: the restart command, how long to wait, where to look next (`{site}` becomes the first part of the host name, such as `az webapp restart -g ISM-WEBAPPS -n {site}`). Keel never restarts anything itself. Put the site's `azurewebsites.net` address in **URL to check**, not a custom domain. **Test** runs both checks.
- **Application Insights (optional):** in the Azure portal, open the app's Application Insights → **API Access**. Copy the **Application ID**, then **Create API key** with *Read telemetry*. Paste both into Keel, never into chat or tickets. The key is stored encrypted, and Settings shows only that one is saved.
- **Deploys come from:** the classic release stage or the pipeline that deploys this app. This adds deploy markers and regression detection.
- **Project:** who sees the monitor. A monitor linked to what deploys it belongs to that project; otherwise pick one. Only people who track the project see the monitor, its Inbox entries and notifications, its Waiting to ship card, its deploys in Delivery to production and its Platform totals. A monitor with no project shows for everyone, as all monitors did before.
- **Production branch** (optional): the branch production deploys from, when Keel's guess is wrong. Waiting to ship compares with it, and for a pipeline its runs on this branch are the production deploys (for a pipeline that builds Develop for testing and master for production, set master). Until the pipeline has a successful run on it, its deploys stay the runs on the branch its automatic runs use, so a branch it never deploys from doesn't leave it with none. Leave it empty and Keel works it out (see Waiting to ship).
- **Development branch** (optional): where work is merged before it goes to production, such as `develop`. With it set, being on the production branch is being live: Waiting to ship lists the commits on the Development branch that the Production branch (the one set, else the repo's default) doesn't have yet, whatever the deploys say, and that came after what the last completed pull request from the Development branch toward the Production branch took: straight into it, or through branches in between, such as `Develop` into `release` and then `release` into `master` (in the last 90 days; Azure DevOps keeps which commit it took, so a squash merge counts too). With no such pull request, the commits the Production branch lacks, except that when that reaches back more than 90 days (squashed or rewritten history), only what reached the Development branch after the Production branch last changed. The card says which it counted from; its card reads `develop → main`, and a pull request into `develop` shows as live in its path to production once `main` has it. If the branch doesn't exist, the card says so instead of counting.

Use **Test** to check a URL and key before saving. Monitors are kept by the Keel server, each shown to the people who track its project, and only Admins can change them. The last 24 hours of checks are kept in the data folder (`monitor-history.json`), so charts are the same for everyone and survive restarts and deploys. When the host runs several copies of Keel, one of them runs the checks; another takes over within 3 minutes if it stops. Azure Monitor alert rules aren't included: reading them needs a Microsoft Entra identity (a service principal) rather than an API key.

### What broke production?

When a monitor is **down** or **degraded**, **What broke?** on its panel in Production, or on its card at the Line's Live station, opens the incident:

- **When it turned bad:** the first failed check after the last good one, or the first of the hours whose requests fail at 2% or more (Application Insights), whichever is earlier.
- **Deploys just before:** the deploys into the environment the monitor is linked to that finished in the day before it turned bad, up to three, newest first, each with who ran it and who approved it (a classic release stage's approvals; GitHub's environment reviews; a YAML pipeline's checks don't say who passed them). With none in that day, the latest one, saying it may not be the cause.
- **What the latest shipped:** its pull requests, riskiest first, each with its [risk](#pull-request-risk) and why, and the work items they mention; **Everything it shipped** opens the deploy.
- **Timeline:** pull requests merging, the deploy being approved, starting and finishing, the app turning bad, and now.
- **Go back:** the last good release, the newest successful deploy before the suspects. For a classic release stage, **Redeploy** it there (asks first; needs a role that can deploy releases). Keel doesn't redeploy a pipeline run, because running it again builds and deploys with today's pipeline: it links the run so you can redeploy it in Azure DevOps. A release no longer listed with its pipeline is the same.
- **Copy incident timeline** (or **Download .md**): all of it as Markdown for the post-incident write-up, with Cause and Follow-ups left to fill in.

A monitor not linked to what deploys it still opens, saying Keel can't tell which deploy came before it.

### Sites with platform endpoints: health and platform totals

Sites can answer the `platform/v1` contract: `GET /health` and `GET /totals`, both with the same JSON envelope (`schema`, `kind`, `product`, `site`, `version`, `status`, `checks`, `data`). A site that names its schema differently needs `KEEL_PLATFORM_SCHEMA` set to that name. The names and order of the figures come from an optional `data/platform-labels.json` (`{ "types": { "id": "Label" }, "areas": { "id": "Label" }, "areaOrder": [], "keyFigures": [] }`); without it, figures read as words made from their ids.

- **Health:** use the site's `/health` address as the URL to check, e.g. `https://shop.example.com/health`. Keel reads the envelope: its `down` (database unreachable) counts at once, `degraded` is flagged with the failing check's message, and product, site and version show on the monitor. An answer that isn't the envelope (restarting, an App Service error page) only counts as down after 3 polls in a row, as the contract asks.
- **Platform totals:** add the site's totals key (its `X-Totals-Key`) to the monitor. It's stored encrypted like the Application Insights key. Keel fetches `/totals` every 1, 6, 12 or 24 hours (24 by default) for the current season or all seasons, one site at a time, with a 5-minute timeout. It never follows redirects with the key. Admins can fetch one site now from its page, or every site they see with **Fetch all** on the Platform totals page: one after another (the ones waiting show as Queued, and the page updates as each one finishes; if the server restarts meanwhile, the queue carries on), leaving out any site fetched in the last 10 minutes, since each fetch keeps the club database busy.
- **The Platform totals page** compares sites on key figures or one area at a time, with the change since the previous fetch. Each site's page shows every figure by area, its trend this season and its monthly counts. **Export CSV** downloads every figure of every site, one row per site and figure, with the season total, the change since the previous fetch and the count for each month. The latest figures and up to 300 snapshots per site are kept in the data folder (`monitor-totals.json`). A 404 from `/totals` on a site whose health answers means the key is wrong or missing; the page says so.

## Security advisories

Once a day the server reads the lock files on the default branch of every repository in the projects people track, asks [OSV](https://osv.dev) (the open advisory database GitHub's, npm's and NuGet's feed into) about their packages, and tells the people who track that project about **new** advisories.

- **What it reads:** each repository's file list on its default branch (one Azure DevOps items call, or the GitHub git tree), then its `package-lock.json`, `npm-shrinkwrap.json` and `packages.lock.json` files, at most 50 per repository and never inside `node_modules/`. Yarn's `yarn.lock` and pnpm's `pnpm-lock.yaml` aren't read yet, nor `packages.config` or projects without a NuGet lock file (`RestorePackagesWithLockFile`).
- **How often:** every hour the server looks for repositories not read in the last day, and reads them as one of the people who track them (their token with sign-in, the server's PAT locally), whether or not anyone has Keel open. When several copies of Keel run, one of them reads. A repository nobody has tracked for 30 days is forgotten.
- **What leaves the server:** only package names, versions and their ecosystem (npm or NuGet) go to `https://api.osv.dev`, then the ids of the advisories it names, to read them. No repository names, file contents or paths. Demo mode answers from a few built-in advisories and never calls OSV.
- **The first look is a baseline.** The first time a repository is read, Keel records what's there and tells nobody: the page lists it ("first look"), but no inbox entry or notification is made. After that, an advisory that wasn't there the day before (a new advisory for a version you already use, or a vulnerable version just merged) is new. One that goes away (the package upgraded) and later comes back is new again.
- **Telling people:** a new advisory at or above your chosen severity (high and critical by default) is an Inbox entry for a week, "act now", linking to its page on osv.dev, with the lock file it was found in and the version that fixes it. So it reaches you the way any urgent entry does: a pop-up in the console, push notifications (the **New security advisories in your repositories** kind in Settings → Notifications) and Teams and Slack channels that pick **New critical or high security advisories in the lock files** (on for new channels; a channel follows the advisory settings of the Admin who set it up).
- **The page:** **Insights → Security advisories** lists each tracked repository with its advisories worst first (severity and CVSS score, package and version, direct or indirect, the advisory and its summary, the version that fixes it, the lock file, when it was first seen), when it was last checked, how many lock files and packages were read, and any lock file it couldn't parse. **Check now** reads one repository again, at most once every 10 minutes.
- **Settings:** **Settings → Security advisories** turns the watch off for you (your repositories aren't read on your behalf and you get no entries) and sets the least severe advisory to be told about: critical only, high and critical, medium and up, or every severity. Advisories OSV gives no severity are listed but never notified.
- **Stored:** what was found, per repository, in the data folder (`advisories.json`, `advisories.mock.json` in demo mode): each advisory's id, package, version, severity, summary, fix, lock file and when it was first seen.
- **The terminal app** shows the entries in its Inbox when it's signed in to a server (`keel login`); run on its own, it doesn't run the watch.

## Azure DevOps security review

**Insights → Azure DevOps security** (and `/security` in the terminal, and `keel security` for a pipeline) reads the tracked projects' own settings in Azure DevOps and lists what they leave open, worst first, each with where it is (`Commerce/pipeline web-CI (NPM_TOKEN)`, `Commerce/repo api (main)`, `service connection prod-sub`), why it matters, and where in Azure DevOps to change it, with a link there. It only reads; it changes nothing. The judging is pure functions over Azure DevOps' REST answers (`server/domain/devopssecurity.js`); findings have the shape every app of the family uses for its security checks (the kit's `findings.js`).

| Severity | What it finds |
|---|---|
| **High** | A pipeline variable, or a variable group's, named like a secret (PASSWORD, SECRET, TOKEN, API_KEY, KEY, CONNECTIONSTRING, SAS, CREDENTIAL…) with a value and not marked secret. Its value is never shown: only the variable's name, and its first characters (`NPM_TOKEN = npm_••••••••`), here, in the terminal and in nothing `keel security --json` prints |
| **High** | A repository's default branch with no required reviewers (no minimum number of reviewers, or required reviewers, policy that's on and blocking) |
| **Medium** | A default branch with no build validation |
| **Medium** | A service connection, variable group or secure file open to every pipeline ("Grant access permission to all pipelines") |
| **Medium** | An Azure Resource Manager service connection scoped to a whole subscription (no resource group) or a management group, or holding an Owner-like role (Owner, User Access Administrator) where Azure DevOps shows the role |
| **Medium** | A public project. One named in `devopsSecurity.publicProjects` in the settings file (`{ "devopsSecurity": { "publicProjects": ["Mobile"] } }`) is meant to be, and shows as low, **Public project (expected)** |
| **Low** | A variable group that keeps secrets in the library rather than linked to an Azure Key Vault |
| **Low** | An Azure service connection that signs in with a client secret rather than workload identity federation, and any service connection shared with other projects |
| **Low** | One reviewer required, with the author's own vote counting |
| **Low** | Self-hosted agents (of the pools the project's agent queues use) far behind: on an older major version, or 15 minor versions behind the newest agent seen, one finding per pool |

- **What it reads:** per project, the project, its pipelines' definitions with their variables (secret ones come back without a value), variable groups, secure files, service connections, who may use each of those (one call each, at most 200), repositories, branch policies, agent queues and the agents of up to 10 self-hosted pools. What the token can't read (each of variable groups, service connections and agent pools needs its own scope) is listed under **Not reviewed**, and the rest is still judged. A project's settings are read at most every 5 minutes; **Review again** (and every `/security`) reads them now.
- **Several projects and organizations:** a service connection or agent pool two projects share is listed once. GitHub owners have nothing to review.
- **Not checked:** variables a YAML pipeline in the repository sets or templates (`${{ variables.X }}` from untrusted sources in scripts), and who may force-push to a branch (that needs the Git repositories security namespace).

**Headless.** `keel security [project] [--json] [--fail-on critical|high|medium|low|none]` runs the review without the screen (straight with Azure DevOps, or through your team's Keel after `keel login`; `--demo` for the demo organization), for a pipeline. It prints the findings worst first with their fixes, and exits 1 when one is as bad as `--fail-on` (high by default), 2 when it can't run (no such project, a bad option, Azure DevOps refused). `--json` prints `{ app: "keel", check: "devops", target, at, counts, projects, gaps?, findings }`, the kit's `securityJson`, which Fleet's security overview reads too; findings there have `rule`, `severity`, `title`, `where`, `why` and `fix` (no excerpts or links).

## Live updates and notifications

While the console is open (a background tab is fine), the server checks Azure DevOps every 30 seconds. You can set 15–600 seconds in Settings. Pages refresh only when something changed. When nobody has the console open, it stops polling.

You get a notification when:
- a deployment approval or a review request is waiting on you
- someone votes on your pull request, or it completes
- a pipeline run you started finishes
- a pipeline or deployment starts failing
- an item becomes blocked, or a P1 bug has no owner
- a new security advisory turns up in a tracked repository's lock files (see [Security advisories](#security-advisories))

Notifications show as pop-ups in the console. Desktop notifications are optional: turn them on in **Settings → Notifications**, along with which kinds you want. The browser tab title shows the "act now" count, for example `(3) Keel`.

### Install as an app, with push notifications

Keel can be installed on a phone or computer like an app, with its own icon, opening full screen. Until it is, a banner in the bottom corner offers it: **Install** where the browser can install it (Chrome and Edge on a computer, Android), or the steps where it can't (Safari on iPhone, iPad and Mac). **Not now** hides it in that browser for a month, and it never shows inside the installed app.
- **Android, Chrome or Edge:** **Install Keel as an app** in **Settings → Notifications**, or "Install app" / "Add to Home screen" in the browser menu.
- **iPhone and iPad (iOS 16.4 or later):** in Safari, tap **Share → Add to Home Screen**, then open Keel from the Home Screen.

Pages fit the screen, so pinch and double-tap zoom are turned off, in the browser and the installed app alike.

**Push notifications** reach that device even when Keel is closed. Turn them on per device with **Turn on push on this device** in **Settings → Notifications**. They cover the same events as the console's notifications, in the kinds you chose there. On iPhone and iPad they only work in the installed app.
- **How often:** the server checks every two minutes, as you, for everyone with a device turned on. Each event is sent once. Tapping a notification opens the page it's about, with the pull request or work item already open.
- **Devices:** each one is listed with a **Remove** button, and **Send a test** checks one is working. A device whose subscription has expired is removed by itself.
- **Requirements:** push needs Keel served over https (or `localhost`).
- **Push services:** Keel sends only to the browsers' push services (Google, Apple, Mozilla and Microsoft), so a device can't make the server call any other address. List any extra push service hosts in `PUSH_ALLOW_HOSTS`.
- **Identifying the server:** messages are encrypted for the one device they're for (RFC 8291). The server identifies itself with a VAPID key pair made on first use, kept encrypted with the server's key: if that key changes (a new `SESSION_SECRET`, or `secret.key` made again), Keel makes a new pair and each device needs push turned on again. Push services may contact the address in `PUSH_SUBJECT`, which defaults to `PUBLIC_URL`.
- **Offline:** the installed app keeps only Keel itself (the page and its files) for quick and offline starts. It never stores Azure DevOps data.

### Android app

Keel also comes as an Android app (an APK to install directly, or an app bundle for Google Play). It's a [Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity): Chrome opens the Keel at one address full screen, with Keel's icon, its launcher shortcuts (Inbox, Production, Pull requests) and push notifications shown as the app's. The app holds none of Keel's code, so deploying a new Keel updates it too. It only needs a new build to change the address, name or icon.
- **Download:** the `keel-android-v…` releases on [Releases](https://github.com/FranciscoNunes-dxspark/fleet/releases?q=keel-android-v&expanded=true) (made by hand with the fleet repository's `release-keel-android.yml` workflow) have `keel-android.apk`, built for `https://keel.example.com`. It needs Android 7.0 or later. Android asks once to allow installing apps from your browser.
- **The server vouches for the app.** Chrome shows its address bar inside the app until the server lists the app's signing certificate at `/.well-known/assetlinks.json`. Set `ANDROID_CERT_SHA256` to its SHA-256 fingerprint, and `ANDROID_PACKAGE` if it isn't `com.example.keel`. Several fingerprints can go in, comma-separated, such as your own key's and Google Play's app signing key (shown in Play Console → App integrity). Without `ANDROID_CERT_SHA256` the address answers 404.
- **Your own build**, for Keel served at another address: make a signing key once with `keytool -genkeypair -v -keystore keel.keystore -alias keel -keyalg RSA -keysize 2048 -validity 10000`, and keep it safe: updates must be signed with the same key. With JDK 17 in `JAVA_HOME` and the Android SDK in `ANDROID_HOME`, run `npm run build:android -- --host keel.example.com --package com.example.keel --keystore keel.keystore`, with the key's passwords in `BUBBLEWRAP_KEYSTORE_PASSWORD` and `BUBBLEWRAP_KEY_PASSWORD`. The host must already be serving Keel, since the icons are downloaded from it. It writes `release/keel-android.apk` and `.aab` and prints the `ANDROID_CERT_SHA256` to set on that server. `--version-code` must go up with every build you upload to Google Play.
- **From GitHub Actions:** "Release the Android app" on the Actions tab builds one for any host and publishes it as a release, from the repository secrets `ANDROID_KEYSTORE_BASE64` (`base64 -w0 keel.keystore`), `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_PASSWORD`.

### Standup mode

**Start standup** on Team → On the line walks through the team one person at a time, full screen (the team picked there, else everyone in the teams you track, each with a slide even when there's nothing to say; with no team picked in Settings, everyone with something on the Line). Each slide shows:

- **Since** the previous working day (Friday on a Monday): work items they hold that were finished or changed state, pull requests they opened or merged, and completed pull requests they voted on. Azure DevOps doesn't say when a vote was cast, so a review counts once its pull request is completed.
- **On the Line now:** how much they hold in Planned, Building and In review, and their stuck cards, worst and oldest first, with why.
- **Reviews owed:** the pull requests waiting on their vote.

The last slide is the **blockers**: everything stuck on the Line, the team's work items and pull requests (and those nobody holds) with every pipeline, deploy, approval and production monitor. Any card opens in the details panel. Arrow keys or **Next** and **Previous** move, the people along the top jump to anyone, **P** pauses the timer, **F** goes full screen and **Esc** ends. The timer per person (1, 2, 3 or 5 minutes, remembered in this browser) shows when time's up and only moves on by itself with **Move on when time is up** ticked.

### Teams and Slack

Admins can have Keel post to team channels in **Settings → Teams and Slack**, whether or not anyone has Keel open:

- **What gets posted:** for each channel, pick from production outages and regressions after a deploy, default-branch pipelines and release stages that start failing, deployment approvals waiting, blocked work items and P1 bugs with no owner, pull requests with no reviewers or stale for twice the limit, and new critical or high security advisories in the lock files. Keel looks every 2 minutes and posts an entry when it appears or becomes urgent, once. A burst of more than 4 at a time goes out as one post.
- **The weekly summary:** last week's summary (the same as the Weekly summary page) on the weekday and hour you choose, in the channel's time zone.
- **The Line's daily digest:** each weekday at the hour you choose, every stage of the Line (marked green, amber or red) with how it moved since the day before, and the cards stuck the longest with why, linking to the Line and the Weekly summary. **Post the digest now** shows how it looks.
- **The standup:** each weekday at the hour you choose, Standup mode as one post: a line per person with what they finished, merged, moved on, opened and reviewed since the previous working day (in the channel's time zone), what they hold and how much is stuck, and the reviews they owe, then the blockers stuck the longest, linking to Standup mode. **Post the standup now** shows how it looks.
- **Language:** English or Português, per channel.
- **Setting up the webhook:** in Teams, open the channel's **Workflows** and pick "Post to a channel when a webhook request is received", then copy its address. Keel sends an Adaptive Card, which the older Office 365 connectors also take. In Slack, add an **Incoming Webhook** to the channel. **Other (JSON webhook)** sends `{ title, text, content, links }` for anything else, for example Mattermost or Discord. Use **Send a test** to check it.
- **Which projects:** tick the projects a channel is about, so one team's channel gets that team's alerts and weekly summary, whichever Admin set it up. With none ticked, it covers the projects of the Admin who added it, as before. A project that Admin tracks keeps their teams and repos; another gets all its repos and its default team ("<Project> Team"). Changing a channel's projects starts it from a fresh baseline, so it doesn't post everything already open in them.
- **Whose view:** with sign-in, Keel reads Azure DevOps for a channel with the token of the Admin who added it (so they need access to its projects) and respects their snoozes and thresholds. Locally it uses the server's PAT.
- **Storage:** addresses are stored encrypted in the data folder (`channels.json`), only https addresses to public hosts are accepted (as for monitors), and Keel never follows a redirect from one. Set `PUBLIC_URL` (for example `https://keel.example.com`) to have posts link back to Keel. When several copies of Keel run, one of them posts.

## Security

What the app already does:

- Your PAT stays on the server and never reaches the browser. The server binds to `127.0.0.1`, so other machines can't reach it.
- **DNS-rebinding guard:** requests whose `Host` isn't `localhost` or `127.0.0.1` (or `PUBLIC_URL`'s host, or a host you list in `ALLOWED_HOSTS`) are refused, so a malicious website can't point its own domain at your machine and read this API.
- Writes need the `x-keel` header and a same-site `Origin`, so other sites can't trigger votes, comments or pipeline runs from your browser.
- A strict Content-Security-Policy, `X-Frame-Options: DENY`, no-referrer and `no-store` on API responses. PR Markdown is sanitized, and the only images loaded are those from your own organization.

What you should do:

1. **Scope the PAT tightly and give it an expiry.** Use only the scopes in the table above, read-only if you just want to look, and only the organization you need. Rotate it when it expires.
2. **Protect `.env`.** It holds your PAT in plain text. Keep it out of git (`.gitignore` already does) and limit it to your Windows account, for example `icacls .env /inheritance:r /grant:r "%USERNAME%:F"`.
3. **Don't set `HOST=0.0.0.0`** unless you add real authentication. Anyone who can reach the port can act in Azure DevOps as you.

Sharing it with your team needs more than the steps above. Every viewer should act as *themselves*, not through your PAT:
- Put it behind Microsoft Entra ID sign-in (for example App Service Authentication, or oauth2-proxy in front of it).
- Replace the PAT with per-user OAuth tokens for Azure DevOps (an Entra app registration with the Azure DevOps `user_impersonation` scope).
- Serve it over HTTPS, keep secrets in Azure Key Vault, and add request logging.

## Several organizations

Keel can show more than one Azure DevOps organization together, and GitHub owners next to them (see [GitHub](#github)). The one in `AZDO_ORG_URL` is the **primary**; Admins add others in **Settings → Organizations** (stored in the data folder, `orgs.json`).

- **Tokens:** with sign-in, each person links a token per organization in Settings → Organizations (the primary's stays under Your account). Create each token for its own organization: Azure DevOps stops accepting tokens created for "All accessible organizations" on 1 December 2026. Someone without a token for an organization simply doesn't see it. Tokens saved before there were several organizations belong to the primary one; nobody has to link theirs again. Locally, `AZDO_PAT` is used for every organization, so it has to be created for "All accessible organizations", and that stops working on 1 December 2026: to keep several organizations after that, use sign-in (`AUTH_MODE=login`).
- **Everything together:** the Line, the Desk, the Control room, Inbox, Pull requests, Work items, Board, Epics, Pipelines, Releases, Team and Insights merge every organization. With more than one, project names show their organization ("Org · Project") in filters, the Board picker and the detail panels. Team counts a person once across organizations (matched by email); Insights are computed over all of them.
- **Work item numbers** are only unique within an organization, so Keel keeps the organization with every item (the API takes `?org=` on `/workitems/:id`).
- **Projects** of every organization are picked in Settings → Projects and repositories.
- **If an organization fails** (an expired token, an outage), it's left out and the others still show; the primary failing works as before.
- **Production monitors** stay shared by the server; deploy markers on their charts come from the primary organization's pipelines and releases.

### GitHub

Keel can also follow **GitHub** repositories next to your Azure DevOps projects: their **pull requests** and **GitHub Actions**. Issues and GitHub Projects aren't included. An Admin adds a GitHub owner (an organization or a user) in Settings → Organizations: pick **GitHub** as the kind and give its address, `https://github.com/your-org` (a GitHub Enterprise Server's address works too). The owner shows as one project in Settings → Projects and repositories, with its repositories to pick from. The primary organization is still the Azure DevOps one.

- **Tokens:** locally (and in the terminal app), Keel uses `GITHUB_TOKEN` from `.env`, or else your GitHub CLI sign-in (`gh auth login`), so no token needs storing. With sign-in, each person links their own GitHub token for the owner in Settings → Organizations. It needs the `repo` and `workflow` scopes (classic), or fine-grained Contents, Pull requests, Actions, Checks and Deployments (read and write). Add `read:org` (classic) or the organization's Members (read) to also see teams asked to review; without it Keel leaves them out.
- **Pull requests:** on the Line, in the Inbox, Pull requests and Insights like any other. Reviews count as votes: an approval is Approved, a change request is Waiting for author, and anyone asked to review who hasn't answered is waiting on. Checks and required reviews show as the PR's checks, blocking when branch protection requires them. While its checks (tests, builds, commit statuses) are still running, a pull request is held: it waits at the merge step ("Checks running" in the list), **Complete…** stays off until they pass (auto-merge can still be turned on, and then merges it once they do), the Inbox doesn't call it approved but not merged, and **c** in the terminal app says to wait. Once they fail, it's held the same way until they're fixed ("Checks failed"). From Keel you can approve or request changes, comment, add reviewers, publish a draft, turn auto-merge on or off, merge (squash, merge commit or rebase, optionally deleting the branch) and close. GitHub has no "approve with suggestions", "reset vote" or semi-linear merge, and Keel can't override branch protection there. On your own pull request there are no review buttons and no **Add me**, since GitHub doesn't let an author review or be asked to review their own.
- **Actions:** each workflow is a pipeline, grouped by repository, with its health, runs, jobs and steps, and the end of a failed step's log. **Run** starts a workflow that has a `workflow_dispatch` trigger. A deployment waiting on an environment's reviewers shows under Approvals and in the Inbox; rejecting it makes the run **declined**, not failed, as in Azure DevOps.
- **Releases:** under Pipelines → Releases, **GitHub releases** lists each tracked repo's recent releases (the latest, and any newer pre-release or draft; older ones on a click) with the files attached to them: a link to download each, its size and how many times it was downloaded. Search finds a repo, tag or file name. Repos without releases aren't listed, and with "All repos" only repos pushed to in the last 90 days are asked about.
- **People:** a GitHub login is matched to the same person in Azure DevOps by email, so their pull requests and reviews count on their Team page row. Keel uses the person's email in the organization's verified domains when GitHub gives it (the organization needs a verified domain; GitHub may only show it to organization members), and otherwise their public profile email. For someone with neither, their GitHub pull requests don't count on their row.
- **Not from GitHub:** work items, boards, sprints, epics, team pages, classic releases and test results. Those pages simply have nothing from it. With "All repos", Keel only asks about runs in repos pushed to within the build lookback (two weeks by default), so an owner with hundreds of repos stays within GitHub's rate limit; picking repos in Settings asks about exactly those.
- **Search lag:** pull requests come from GitHub's search, which can take a minute to list a brand-new one.

## Hosting it for your team (Hostinger or any server)

With `AUTH_MODE=login`, Keel has its own accounts. Each person signs in with an email and password, then links **their own** Azure DevOps PAT once, so votes, approvals and comments are recorded under their own name. This needs no Microsoft Entra app registration.

### Accounts and roles

| Role | Can do |
|---|---|
| **Admin** | Everything, plus manage users and production monitors |
| **Developer** | Pull requests (create, vote, comment, complete), work items and boards, run pipelines and releases, approve deployments |
| **PM** | Work items and boards, run pipelines and releases, approve deployments. Pull requests are read-only |

Everyone can see everything. Roles only limit what a person can change, and the server enforces them, not just the screens. Azure DevOps permissions still apply on top: a PM can't approve a deployment that Azure DevOps doesn't let them approve.

- **First admin:** on first start the sign-in page asks for a setup code. Set `ADMIN_SETUP_CODE` in `.env`, or use the one the server prints in its log (`pm2 logs keel`). A printed code stays the same across restarts until the first admin exists (it is kept in `setup-code.txt` in the data folder). The first account becomes Admin.
- **Where:** **Users** is a tab of **Team** in the menu, for Admins only.
- **Inviting people:** **Users → Invite someone** creates a link for an email address and role. Keel doesn't send email, so copy the link and send it yourself. It works once and expires in 7 days. The person picks their name and password, then links their token.
- **Forgotten passwords:** on **Users**, choose **Reset password** to get a new link. Using it signs that person out everywhere.
- **Managing access:** change a role, disable an account (signs it out at once) or remove it. There's always at least one active Admin.
- **Synced settings:** projects, teams, inbox snoozes, theme, notification choices, language and saved views belong to the account, so they follow you to any device.

### What's stored where

- **Passwords** are hashed with scrypt.
- **Tokens:** each PAT is checked against your organization, then stored encrypted (AES-256-GCM) using `SESSION_SECRET`. It's never sent back to a browser. **Settings → Your account** replaces or disconnects it. If Azure DevOps stops accepting a token (expired or revoked), that person is asked for a new one. A token that only lacks the scope one feature needs is kept, and that feature says so.
- **Browser:** only a random session cookie (HttpOnly, SameSite=Strict, and Secure/`__Host-` behind HTTPS).
- **Sessions** last `SESSION_DAYS` (7 by default, renewed while you use it, 30 days at most). Changing your password signs out your other devices.
- **Terminals** signed in with `keel login` (`terminals.json`): only a SHA-256 hash of each one's token, with the name it gave (user and computer), the IP it signed in from, and when it was last used. Their tokens reach the API as you, never the account pages (password, Azure DevOps token, users), and end after 90 days unused, on a new password, or when the account is disabled or removed. **Settings → Your account** lists and signs them out.
- **Rate limits:** after 10 failed sign-ins from one IP, or 5 for one email address, sign-in is blocked for 15 minutes.
- **Push notifications:** each device's push address and keys are stored encrypted in `push.json`, with the server's VAPID private key. A device is listed only for the person who turned it on there.
- **Security advisories:** what the daily watch found in each tracked repository's lock files, in `advisories.json` (no file contents). Only package names and versions are sent to osv.dev.

To try accounts and roles before deploying, run on demo data with `AUTH_MODE=login` and `AZDO_MOCK=1`. Demo accounts are kept apart from real ones, and any token-shaped value links to the demo organization.

### What you need on Hostinger

The app is a Node.js server, so it needs a **VPS**, or a plan that can run **Node.js apps** (Node 22 or later). Point a Node.js app at the fleet repository with the **repository's root** as the app's folder and `apps/keel/server/index.js` as its entry file: it installs there (`npm install` or `npm ci`), and the install builds the web app too, so no build command is needed. Not `apps/keel` itself: every dependency is installed at the root, so that folder deployed alone can't start. PHP-only shared hosting can't run it. You also need a domain or subdomain with HTTPS.

Set Keel's settings (`AZDO_ORG_URL`, `AUTH_MODE`, `SESSION_SECRET`, `TRUST_PROXY=1`, …) as the Node.js app's environment variables in hPanel. Keel reads a `.env` in `apps/keel`, then one at the repository's root, where Hostinger may write them; a value set in more than one place takes the real environment's, then `apps/keel/.env`'s. On start, the log shows `Encryption key: … fingerprint …` for each server process: if two show different fingerprints, they see different `SESSION_SECRET`s, and a token linked through one can't be read by the other. Keel listens on the port Hostinger gives it in `PORT` (`API_PORT` wins when set), so leave both of those and `HOST` unset there.

### Where Keel keeps its data

Accounts, sessions, settings and monitors are files in a data folder. The server log shows which one (`Data folder: …`) when Keel starts.

- **Hostinger Node.js apps:** every deploy builds into a new `hbuilds/versions/<build>` folder and deletes the old one, so a `data/` folder inside the app would be wiped on each publish. Keel detects this and uses `~/domains/<your-site>/keel-data`, next to `hbuilds`, which deploys don't touch.
- **Anywhere else:** `data/` in the app folder.
- **Your choice:** set `DATA_DIR` to an absolute path.

Also set `SESSION_SECRET` in the host's environment variables. Without it, the encryption key is generated into the data folder, and losing it means everyone links their token again.

### Steps (Hostinger VPS, Ubuntu)

1. **Install Node.js 22, nginx and Certbot:**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt-get install -y nodejs nginx certbot python3-certbot-nginx
   ```
2. **Get the code** onto the server (a git clone of the fleet repository, or an upload of it), then build Keel in its folder:
   ```bash
   cd apps/keel && npm ci && npm run build
   ```
   npm installs Keel as a workspace of the repository's root, from the root's `package-lock.json`, so the whole repository has to be there, not only `apps/keel`; the steps below run in `apps/keel`.
3. **Create `.env`.** Leave out `AZDO_PAT`, because nobody's token lives in config:
   ```ini
   AZDO_ORG_URL=https://dev.azure.com/your-org
   AUTH_MODE=login
   SESSION_SECRET=<output of: openssl rand -hex 32>
   ADMIN_SETUP_CODE=<a code only you know, for creating the first admin>
   PUBLIC_URL=https://keel.example.com
   TRUST_PROXY=1
   HOST=127.0.0.1
   API_PORT=4280
   ```
   `PUBLIC_URL` is the address people open. Keel serves only that host (plus `localhost`), and Teams and Slack posts link to it. If Keel is also reached by another name, such as `www.keel.example.com`, list it in `ALLOWED_HOSTS`.
4. **Keep it running** with pm2, so it restarts on crash and after reboot:
   ```bash
   sudo npm i -g pm2 && pm2 start server/index.js --name keel && pm2 save && pm2 startup
   ```
5. **Put nginx in front.** Live updates need buffering off on `/api/events`:
   ```nginx
   server {
     server_name keel.example.com;
     location / {
       proxy_pass http://127.0.0.1:4280;
       proxy_http_version 1.1;
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
     }
     location /api/events {
       proxy_pass http://127.0.0.1:4280;
       proxy_http_version 1.1;
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
       proxy_buffering off;
       proxy_read_timeout 1h;
     }
   }
   ```
   Then turn on HTTPS:
   ```bash
   sudo certbot --nginx -d keel.example.com
   ```
6. **Back up and protect the data folder** (`data/`, or `DATA_DIR`). It holds the accounts, everyone's settings and the encrypted tokens. Keep `SESSION_SECRET` safe: without it, stored tokens can't be decrypted and everyone has to link theirs again. Anyone who has both the data folder and the secret can use the stored tokens.
7. **Updating:**
   ```bash
   git pull && npm ci && npm run build && pm2 restart keel   # in apps/keel
   ```
   Anyone with Keel open (in a browser or the installed app) sees **A new version of Keel is available** within 10 minutes, or as soon as they come back to the tab, and **Update** reloads into it. Each build has its own id (`build.json`), so this works for any way of deploying a new build.

8. **Create your account:** open the site, enter the setup code, then invite your team from **Users**.

Teammates create their own token from the "How to create a token" steps shown after they first sign in. Ask them to use the scopes listed above and a sensible expiry.

## Appearance

**Settings → Appearance** sets the color mode (System, Dark or Light) and an accent color (Green, Blue, Violet, Teal, Magenta, Coral or Sand). The choice is saved in your browser, and with sign-in it also follows your account to other devices.

**The logo** shows how things are. In the top bar's corner its cursor blinks while Keel checks Azure DevOps, and a red dot appears while Azure DevOps answers Keel's live checks with an error (hover over the logo for what it means). It also blinks while a whole page loads. With reduced motion turned on in your system, it keeps still.

**Language:** English or Português (Portugal), in the same place. It follows your account like the theme; the first visit uses the browser's language. Text from Azure DevOps (titles, names, states, board columns) is shown as it is there. Translations live in `client/src/locales/pt/`, keyed by the English text; text the server sends is matched by templates in `server.js` there.

**Details panel:** a pull request, work item, pipeline run or commit opens in a panel on the right. A work item's and a pull request's panels show **Its path to production**: each step of the change along the Line, from created and started, through each pull request reviewed and merged, the pipeline run that built the merge, each production target it's waiting to ship to, being deployed to or already in (merged before that target's latest deploy, and not among what it's still waiting to ship), to how that app is doing now, with where the change is now. Where a pipeline's listed runs don't reach back to the merge, it says the merge was built since rather than naming a run. It opens over the page, which stays put behind it, so only the panel scrolls; the row it shows is lit, and **Esc** or **✕** closes it. The button beside **✕** widens it (to most of the window, up to 1200 pixels) or narrows it again, and the panel opens the way you left it on that browser. A comment box grows as you write, can be dragged taller, and **Expand** gives it most of the window; **Ctrl** or **⌘** + **Enter** posts it, and **Preview** shows it as it will read.

**Remembered choices:** the board's project and team, list filters, tabs and toggles stay as you left them when you move between pages or reload (per browser).

**Saved views:** on Pull requests, Commits and Work items, **Save view** keeps the current filters under a name ("Stale in Commerce"), shown as a chip above the list. Views follow your account like the theme. **Copy link** gives an address that opens the page with those filters, to send to someone.

## How it works

```
client/          React + Vite UI (dark theme, IBM Plex)
server/
  index.js       Express: /api + built UI from dist/
  routes.js      HTTP layer; writes require the x-keel header
  service.js     Scopes everything to tracked projects/repos, caching
  azdo/          REST client (PAT or Azure CLI auth, retries on 429/5xx and once on a 401, paging, concurrency limit) + provider
  github/        A GitHub owner as an organization: REST + GraphQL client (token or gh CLI), provider, mapping
  providers.js   Each organization's provider, by its kind
  mock/          Demo providers with the same interface (Azure DevOps, and a fake GitHub API for github/)
  domain/        Pure logic: PR signals, inbox rules, workload, pipeline health, insights, release notes, commits,
                 delivery (DORA), DORA by project and team, the weekly summary and the security review
cli/             The terminal app (Ink): the same service as the server, in-process; bin/keel.js starts it
test/            node:test tests for the domain logic and the terminal app
```

- **Process-agnostic.** "Done" is decided by Azure DevOps *state categories*, not state names, so Agile, Scrum, Basic, CMMI and custom processes all work. Work item queries use category groups (`Microsoft.RequirementCategory` and so on), not hard-coded type names.
- **Security.** The PAT lives only on the server. The server binds to `127.0.0.1`, and every write needs a custom header so other websites can't drive the API from your browser. Don't set `HOST=0.0.0.0` unless you're sure about who can reach the port.
- **Load.** Lists are cached for 60 seconds, and each write clears the related cache. The **Refresh** button clears everything. Requests are capped at 6 in flight and back off on throttling.

## Limits

- The changed-files list has no line counts (+/−) because the Azure DevOps REST API doesn't provide them. Images in pull requests, work items and comments load only from your own organization, or from the text itself: a screenshot pasted in as a base64 `data:` image (PNG, JPEG, GIF, WebP, BMP, AVIF or an icon) shows as it is. External images, and SVGs written into the text, show as a placeholder, so no tracking pixels are fetched.

- Group reviewers (for example "[Project]\Team") are shown, but a PR only counts as "waiting on your review" when you are a direct reviewer.
- Work item queries return up to 1,000 open items per project.
- All read views have been checked against a real Azure DevOps Services org. Write actions (vote, comment, reviewers, auto-complete, abandon, work item updates, re-running pipelines) have only been exercised on demo data so far. Error messages from Azure DevOps are passed through to the UI.
- GitHub sources have only been exercised on demo data so far, reads and writes alike. GitHub's error messages are passed through to the UI.
- Azure DevOps reports a team's last iteration as "current" even when it ended long ago or has no dates. The Sprint page shows it with a warning, and the inbox and team pages ignore sprint membership until a dated iteration covers today.
- The advisory watch reads npm's and NuGet's lock files only: Yarn and pnpm lock files aren't read yet. Version ranges are compared by their dotted numbers to show the fix, which can be off for pre-release versions (osv.dev's own answer decides which versions are affected).
- A work item counts as blocked if it has the blocked tag, a state with the same name (default `Blocked`), or the CMMI Blocked field set.

## Scripts

| Command | |
|---|---|
| `npm run dev` / `npm run dev:mock` | API with auto-restart + Vite dev server on :5173 |
| `npm run build` | Build the UI into `dist/` |
| `npm start` / `npm run start:mock` | Serve the API and built UI on :4280 |
| `npm run cli` / `npm run cli:demo` | Keel in the terminal (needs a real terminal) |
| `npm run build:cli` | The terminal app as a standalone executable in `release/` (`-- --all` for every platform) |
| `npm test` | Domain logic and terminal app tests |
