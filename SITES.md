# Saltline 2.0 for ChatGPT Sites

**Attach `Saltline - Sites.zip` in a Sites conversation.** The archive contains this guide and one playable file at `dist/index.html`. The HTML is identical to `Saltline.html` in the local release. It needs no build, API keys, account, game server or external assets.

## Suggested request

> Create a new private ChatGPT Site called Saltline from this ZIP. Use the existing game unchanged. Serve dist as the static directory with dist/index.html as the entry point. Keep the game full screen and allow sound after the first interaction. Preserve the inline JavaScript, WebAssembly, embedded images, models, fonts and radio audio. Use a new Sites project ID. Verify the tutorial starts, play through to the radio, open the Rookie briefing, deploy into Dead Air, then pause and resume. Also check the menu and touch controls in landscape. Leave any earlier editions intact. Publish privately and give me the Site link and the checks you completed.

If attaching the HTML alone, ask Sites to put the file at `dist/index.html`. A regular static host can serve the same file as `index.html`.

## Check the published Site

1. Start **Tutorial**. Walk to the line, face the first target, aim, shoot both plates, reload and use the radio. The yellow gate should open after the reload.
2. Choose **Campaign on Rookie** and **Deploy**. Try **P** to pause. Open **Settings** to see the active renderer. Adaptive quality is the default.
3. If the preview blocks mouse capture, drag to look or use the arrows. Hold **Z** to aim and **F** to fire. Try a direct browser tab for captured mouse input. On a phone, drag on the right to aim and use the left stick to move.
4. After reaching a checkpoint, reload the same Site. Confirm the campaign resumes and that **More modes → Firing range** leaves that save intact.

Each browser origin keeps its own local saves. Moving from a local copy to a new Site starts a separate profile. When storage is denied, progress lasts for that tab. An embedded preview can restrict mouse capture, audio, fullscreen, graphics, gamepad access or persistent storage. The local iframe test cannot establish the final host's permissions.

The Sites archive intentionally excludes the movie, source code project, development dependencies and earlier edition. The archive runs independently of the public game.
