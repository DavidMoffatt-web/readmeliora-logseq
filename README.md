# ReadMeliora for Logseq

For [ReadMeliora](https://readmeliora.com), a read-later app. Syncs your highlights, and if you like the articles themselves, into your graph. One way, from ReadMeliora to Logseq. Free; needs a ReadMeliora account, which is free too: [create one](https://readmeliora.com/signup).

![A page in Logseq with the highlights of an article and a note under one](https://raw.githubusercontent.com/DavidMoffatt-web/readmeliora-logseq/main/docs/logseq.png)

**Alpha.** We don't use Logseq ourselves, so tell us what works, what doesn't, and whether the layout makes sense in Logseq at all. Suggestions and bug reports are welcome: open an issue on this repository or email [support@readmeliora.com](mailto:support@readmeliora.com).

Made for **file-based graphs** (Markdown). The database version of Logseq is still in beta and is not supported.

Use Obsidian? See [ReadMeliora for Obsidian](https://github.com/DavidMoffatt-web/readmeliora-obsidian).

## Before you install

- **You need a ReadMeliora account.** It is free, and so is the plugin.
- **The plugin uses the network.** It connects to `readmeliora.com` to fetch your highlights, labels and, if you turn it on, article text. Pictures in article text and cover pictures are links to the original sites, which Logseq loads from them. Nothing from your graph is sent. The only thing sent from your side is what pairing needs (the pairing code and the graph name), the unpair request, and the device key and sync position that come with each fetch.
- What ReadMeliora keeps about your account is in its [privacy policy](https://readmeliora.com/privacy). The plugin itself collects no usage data.
- A paired graph can only read. Revoke it at any time under **Settings › Apps & devices** in ReadMeliora.

## Code, tags and links in saved text

Code in saved text is made harmless before it is written, so that a saved page does not run anything in Logseq. The same goes for HTML tags other than plain ones such as a table's, and for links that open an app instead of a web page: they show as text. Because of this, the text can hold an invisible character, and a code block can lose its language.

## Install

1. From the latest release on this repository, download `logseq-readmeliora.zip` and unzip it somewhere you will keep it.
2. In Logseq, turn on **Settings › Advanced › Developer mode**.
3. Open **Plugins**, choose **Load unpacked plugin** and pick the `logseq-readmeliora` folder.
4. In the plugin's settings, choose **Create account** if you have none yet, and **Get a code**. ReadMeliora opens in your browser: get a pairing code there and enter it in **Pairing code**.

The graph that is open is paired; pair each graph you want to sync.

## What is saved

- **Highlights** (on): one page for each article with highlights, under `ReadMeliora/Highlights/`.
- **Full text of highlighted articles** (off): saves those articles under `ReadMeliora/Library/`.
- **Sync all items** (off): saves everything in your Inbox, Library and Archive under `ReadMeliora/Library/`, with its text. Full text is always on while this is. ReadMeliora gives up to 1,000 texts a day; the rest follow on later days.

## Commands

In the command palette: Get a pairing code, Sync now, Resync this page, Resync all, Show my labels, Show connection, Unpair this graph, and Reset. There is also a sync button in the toolbar.

**Reset** deletes every page the plugin made, including anything you wrote on them. It asks you to run it twice.

## How pages are laid out

- Highlight pages are named like `ReadMeliora/Highlights/On slow mornings`, with page properties (`readmeliora-id::`, `full-title::`, `source::`, `site::`, `type::`, `labels::`, `saved::`, `cover::`, `word-count::`, `readmeliora::`, `status::`). Library pages, like `ReadMeliora/Library/On slow mornings`, have the same, with `readmeliora-text-id::` as their id. When an article has both, `full-text::` and `highlights::` link them. A `status::` you set to something other than `inbox`, `library`, `archive` or `deleted` is left as it is. The title is in `full-title::` because `title::` would rename the page.
- Each highlight is one block: its `readmeliora-highlight::` property first, then the quoted text, an empty line, and the link and tags. Your note is a block under it. The plugin rewrites those two; blocks and properties you add are left alone.
- A highlight deleted in ReadMeliora is removed, unless you choose to keep it (marked `readmeliora-deleted:: true`) or you have added blocks under it or under its note. A cleared note with blocks under it is emptied, not removed.
- Properties are fixed; templates change only the header and highlight blocks and the page name. An empty template setting means the default, which for a highlight is the quoted text, then an empty line, then `Page N · [Open in ReadMeliora](…)`, then `Tags: …`.
- A Library page's text is under a **Full text** block. Until it arrives, a block says so; an article with no text has a link to it instead. Full text that you have added to is kept when a newer text is written beside it.
- An article deleted in ReadMeliora has its Library page deleted, unless you have written on it or choose to keep it; a page that stays is marked `status:: deleted`.
- A graph keeps the ReadMeliora address it paired with.
- Screenshot highlights link to ReadMeliora; the image is not copied into the graph.

## Templates

Three templates: the **name** of new pages (default `{{ title }}`), a **header** at the top of the synced part (empty by default) and each **highlight**. An empty template means the default; a custom template only replaces the text it covers, not the properties. A template with a mistake does not stop the sync: the default is used and you are told once. A line that ends with a `{% … %}` tag is joined to the next line's output; use `{{ 'x' if y }}` inside a line.

Variables in the name and header templates, and in highlight templates as `item.<name>`:

| Variable | Meaning |
| --- | --- |
| `title` | Title |
| `url` | Source address |
| `site` | Site |
| `type` | `article`, `pdf`, `book`, `video`, `email`, `other` or empty |
| `savedAt` | When saved (ISO time) |
| `labels` | List of label names |
| `picture` | Cover picture address |
| `wordCount` | Word count |
| `readmelioraUrl` | The article in ReadMeliora |
| `removed` | True when it was deleted in ReadMeliora |
| `highlightCount` | Number of highlights |

Variables in the highlight template:

| Variable | Meaning |
| --- | --- |
| `text` | The highlighted text |
| `note` | Your note, which also gets a block of its own under the highlight |
| `tags` | List of highlight tags |
| `color` | `yellow`, `green`, `blue` or `pink` |
| `page` | PDF page, or empty |
| `url` | The highlight in ReadMeliora |
| `createdAt`, `updatedAt` | ISO times |
| `isScreenshot` | True for a screenshot highlight |

Filters: `quote` puts `> ` before each line, `date` gives `YYYY-MM-DD`, plus Nunjucks' own.

## Develop

Needs Node 22.18 or later.

```sh
npm install
npm test          # tests
npm run lint      # refuses code that broke before (test/lint/, eslint.config.mjs)
npm run lint:prune # after you fix some of the old ones that eslint-suppressions.json counts
npm run build     # type-checks and builds dist/
npm run package   # build, then build/logseq-readmeliora.zip
npm run dev       # rebuilds on change
npm run core      # gets the newest core/ from the Obsidian plugin
npm run test:logseq     # the plugin in the real Logseq
```

The last one needs Linux with `xvfb` and Playwright. It downloads Logseq once, uses an empty graph and a stand-in for ReadMeliora, and leaves screenshots in `readmeliora-apps/run` in the temporary folder. `LOGSEQ_VERSION` picks another version.

`src/` holds the plugin. `core/` is a copy of the code it shares with the [Obsidian plugin](https://github.com/DavidMoffatt-web/readmeliora-obsidian), which is where to change and test it.

## Release

1. `npm version patch` (or `minor`). The tag must be the bare version, such as `0.3.3`.
2. Push the tag. The release workflow builds the plugin and attaches the zip to a GitHub release.
