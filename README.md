# T3 Chat

Read a long Hermes conversation one question at a time. T3 Chat groups each prompt with its reply and keeps tool calls folded until you need them. Switch to **Native Chat** without opening another session or moving your history.

T3 Chat runs in Hermes Desktop and the Webapp. The plugin ID is `hermes-t3activity`; the view in the chat toolbar is called **T3 Chat**.

## Why use T3 Chat?

If you’ve ever scrolled back in Native Chat and had the thread jump up or down just as you found the answer you wanted, T3 Chat is built for that moment.

**Scroll quickly without losing your place.** T3 Chat shows the latest exchanges first, then loads older messages in batches in the background. As earlier replies appear above you, it keeps the passage you’re reading in view. Select **Jump to latest** when you’re ready to catch up.

**Skip the tool output until you need it.** The reader loads prompts and replies first. Expand a tool count to fetch the list of calls, then open a call to load its input and result. A long run of tools can take up just one line in the conversation.

**The trade-off is opening time.** T3 Chat is a plugin with its own history request, so it can take a little longer to open than Native Chat. Use the **Native Chat** and **T3 Chat** buttons at the top of the conversation to switch views without leaving the chat.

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

After a CLI install, check **Capabilities → Plugins** and turn on the Desktop UI if it is off. If Desktop connects to a remote backend, install the agent plugin on the backend and the Desktop UI on the computer running Desktop. Select **Desktop UI** only if the backend is already installed.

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
