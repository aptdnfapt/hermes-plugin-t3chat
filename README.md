# T3 Chat

A conversation view for Hermes. Select **T3 Chat** above the composer to read prompts and replies together. Expand a tool count to inspect individual calls. Choose **Native Chat** to return to the standard transcript. Settings lets you choose your preferred view.

The reader pages through existing conversations without creating a second history database. Hermes retains the composer, permissions, and session controls.

## Installation

Install the project as a local Hermes plugin using the ID **hermes-t3activity**. Register the desktop subdirectory as the UI plugin with the same ID. Enable the plugin and reload the Webapp. The reader uses internal Hermes session interfaces; check compatibility after upgrades.

## Tests

Run **python tests/reader.py** in a Hermes 1.1 Python environment. For the disclosure test, install Playwright and Chromium, then run **python tests/check.py** from the repository root. Set CHROMIUM_PATH to use an existing Chromium executable.
