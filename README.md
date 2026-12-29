# T3 Chat

T3 Chat is an independent plugin for **Hermes Desktop and the Hermes Webapp**. It’s not affiliated with [T3 Chat](https://t3.chat/). You don’t need to install that app or create an account there to use this plugin.

## Why use T3 Chat?

- **Less scrollback glitchiness.** As older messages load, T3 Chat keeps the passage you’re reading in view instead of jumping up or down.
- **Find your own prompts faster.** Prompt Focus shows your full questions and reduces long AI replies to short, faded previews.
- **See details on demand.** Expand a tool count to see the calls, then open one to read its input and result.
- **Switch views without losing your place.** T3 Chat can take a little longer to open because it loads history separately. Switch back to Native Chat at any time in the same conversation.

## Prompt Focus

Looking for something you wrote several replies ago? In the example below, you can spot the question about the bike route without scrolling through every trail recommendation.

[![Prompt Focus showing six complete hiking questions with short, faded AI replies and the toolbar above them](docs/images/prompt-focus.png)](docs/images/prompt-focus.png)

1. In **T3 Chat**, select the speech bubble to the left of **Native Chat**. Your prompts expand, attached images stay with them, and AI replies collapse.
2. Scroll to the prompt you want. Tap a reply preview to read it from the beginning, then select **Collapse reply** to fold it again.
3. Turn **Prompt Focus** off to read the full conversation at that point, or select the down arrow to **Jump to latest**.

## Native Chat vs. T3 Chat

These Webapp screenshots show the same conversation. In T3 Chat, look for **3 tool calls** just above the final reply. Click either image to see it at full size.

| Native Chat | T3 Chat |
| --- | --- |
| [![Native Chat showing the trail comparison and work summary](docs/images/native-chat.png)](docs/images/native-chat.png) | [![T3 Chat grouping prompts with answers and folding three tool calls](docs/images/t3-chat.png)](docs/images/t3-chat.png) |

## Install from GitHub (recommended)

Install T3 Chat directly from [aptdnfapt/hermes-plugin-t3chat](https://github.com/aptdnfapt/hermes-plugin-t3chat) using the Hermes plugin manager. A Hermes Marketplace listing is planned for later.

### Terminal

```sh
hermes plugins install https://github.com/aptdnfapt/hermes-plugin-t3chat.git --enable
```

### Hermes Desktop

1. Open **Capabilities → Plugins → Install from Git**.
2. Paste `https://github.com/aptdnfapt/hermes-plugin-t3chat.git`.
3. Select **Agent plugin** and **Desktop UI**, then enable both for the profile you use.

- **CLI install:** Check **Capabilities → Plugins** and enable the Desktop UI if it’s off. The plugin ID is `hermes-t3activity`.
- **Remote backend:** Install the agent plugin on the server and the Desktop UI on the computer running Desktop. Select **Desktop UI** only if the backend is already installed.

## Alternative: clone and link a checkout

Use this instead of a managed install if you want Hermes to read directly from a local checkout. The example is for macOS or Linux with the default profile and UI on the same machine. It uses `HERMES_HOME` when set. If you already have a checkout, start inside it and skip the first two commands.

```sh
git clone https://github.com/aptdnfapt/hermes-plugin-t3chat.git t3-chat
cd t3-chat
```

From the repository root, run:

```sh
(
  set -eu
  root=$(pwd -P)
  home=${HERMES_HOME:-"$HOME/.hermes"}
  agent="$home/plugins/hermes-t3activity"
  ui="$home/desktop-plugins/hermes-t3activity"
  test -f "$root/plugin.yaml" && test -f "$root/desktop/plugin.js" || exit 1
  for dest in "$agent" "$ui"; do
    if [ -e "$dest" ] || [ -L "$dest" ]; then
      printf "Already installed: %s\n" "$dest" >&2
      exit 1
    fi
  done
  mkdir -p "$home/plugins" "$home/desktop-plugins"
  ln -s "$root" "$agent"
  ln -s "$root/desktop" "$ui"
  hermes plugins enable hermes-t3activity
)
```

The first link supplies the conversation API. The second supplies the chat interface. Keep the checkout in place; moving it breaks both links. For a separate Desktop installation, use **Capabilities → Plugins → Open folder** to locate the UI directory on that computer.

## Open your first chat

1. Reload the Webapp or run **Reload desktop plugins** from the Desktop command palette.
2. Open an existing conversation and choose **T3 Chat** above the composer.
3. Scroll up for older exchanges. Expand a tool count, then select a call to see its input and result. Use the down arrow to return to the latest reply.
4. Choose **Native Chat** for the original transcript. Under **T3 Chat → Default chat view**, choose **T3 Chat**, **Native Chat**, or **Remember last used**.

If the switch is missing, check the Desktop UI toggle. If the switch appears but history does not load, check the backend in the same profile:

```sh
hermes plugins list
hermes plugins doctor hermes-t3activity
```

## Data and compatibility

The reader uses the existing Hermes conversation store, not a second history database. Expanded calls may show sensitive tool inputs or results. Hermes still handles sending, stopping, and approvals. The reader uses internal session interfaces and observes the native chat interface for live activity. Check compatibility after Hermes upgrades.

## Tests

Run `python tests/reader.py` in a Hermes 1.1 Python environment. For the disclosure test, install Playwright and Chromium, then run `python tests/check.py` from the repository root. Set `CHROMIUM_PATH` to use an existing Chromium executable.
