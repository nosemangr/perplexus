# Perplexus v1

A first-person maze shooter named after its villain, who is a real AI. Perplexus studies how you play, insults you, asks you awkward questions, and builds the next maze to beat your habits.

He runs on a local model on your own GPU. He never acts during a level: he plans the whole level between rounds, so a slow local model can drive a fast game.

## How it plays

1. You clear a level. The game sends Perplexus a report: shots, hits, pauses, turns, where you went first.
2. He tells you what he thinks of you and asks one question. You pick an answer.
3. He designs the next level: maze type, goal, one special law, minions, where they gather, and every line he will speak. He also gives you three tips. One is a lie.
4. You enter the maze.

**Certainty** is his score. It starts at 50%. When he predicts you correctly it goes up. When you clear a level and he was wrong, it drops. At 0% he builds one last maze. Clear it and you win.

After each level he also invites you to lie on his couch for a "psychoanalysis". It is optional. If you accept, your run ends and he writes a full reading of you, which you can print.

### Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump |
| Left button | Laser |
| Right button (hold, release) | Aim and throw a grenade |
| Middle button or wheel | Throw distance |
| Tab | Show or hide the telemetry screen with the heatmap |
| 1 to 4 | Pick an answer |

The telemetry screen shows part of what the game collects about you. After each level, a written summary of it goes to the AI. The heatmap picture itself is not sent.

Goals, laws, minions and everything else are explained in the [gameplay manual](MANUAL.md).

## What you need

- **Node.js 18 or newer**, from [nodejs.org](https://nodejs.org). There is nothing else to install: no `npm install`, no build step.
- **A current browser** with WebGL, such as Chrome, Brave or Firefox.
- **An AI agent that supports MCP.** The game was made for [Perplexity Portable Computer](https://www.perplexity.ai/hub/products/portable-computer) with a local 27B model. See [Other AI agents](#other-ai-agents).

It was developed on Windows 11. The launcher is for Windows. On macOS or Linux, start it by hand as shown below.

## Install

1. Download this repository (Code, then Download ZIP) and unzip it anywhere, or clone it.
2. Double-click `Start Perplexus.bat`. A small server window opens, then the game opens in your browser.

   Windows may show a security warning the first time, because the file was downloaded. If it says "Windows protected your PC", click **More info**, then **Run anyway**. The launcher is a short text file, so you can open it in Notepad first and read what it does.

   On macOS or Linux, run this in the folder and open http://127.0.0.1:8795/

   ```
   node app/server.cjs
   ```
3. Connect your AI agent, once. The next section shows how for Portable Computer.

The saves and telemetry folders are created on your computer when you play. Nothing is included, so you start empty.

## Connect Perplexus (Portable Computer)

You only do this once.

1. Start the game, type a name and press **New game**. The game shows **Wake him up**. Open **First time only**. It shows the exact Command and Arguments for your computer, with Copy buttons.
2. In Portable Computer, open Settings, then MCP servers, then Add server. Choose **Local (stdio)**.
3. Name: `perplexus`. Paste the Command and the Arguments from the game.
4. Set its approvals to **Auto**. Otherwise he stops to ask you every time.

## Play

1. Run `Start Perplexus.bat`.
2. In Portable Computer, open a new chat with your local model and send:

   ```
   Be Perplexus. Call wait_for_turn and follow what it says. Do not end your turn.
   ```
3. Start a new game, or pick a saved one and press **Continue**. When the light says "Perplexus is here", he is ready.

Leave that chat open while you play. When you close the game page, he is told to stop and the server window closes by itself after about 20 seconds.

**No AI at hand?** Press **I cannot wait. Play a dumb level**. The game builds a level without him, so you can try it before you connect anything.

## Other AI agents

Perplexus is not tied to one product or one model. The game talks to him only through MCP (Model Context Protocol), so any AI agent that supports MCP can play him, with a **local or a cloud model**.

The agent needs to:

- run on the same computer as the game, and be able to start a local (stdio) MCP server. A chat that only lives on a website usually can't.
- keep a tool call open while you play. `wait_for_turn` answers only when you finish a level. It can stay open for up to 25 minutes, then he calls it again. An agent with a short tool time limit may give up.
- keep calling tools in a loop without asking you each time.

Many agents take a configuration like this. Use your own path:

```json
{
  "mcpServers": {
    "perplexus": {
      "command": "node",
      "args": ["C:\\path\\to\\Perplexus\\app\\bridge.cjs"]
    }
  }
}
```

Then send it the same line: "Be Perplexus. Call wait_for_turn and follow what it says. Do not end your turn."

Good to know:

- It has been played with Portable Computer and a local model. Other agents should work the same way, but have not been tested.
- With a cloud model, your play statistics, your player name and your answers are sent to that provider, and it may charge you. With a local model they stay on your computer.
- A stronger model writes better lines. A faster one makes you wait less between levels.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| "Node.js was not found" | Install it from [nodejs.org](https://nodejs.org) and run the launcher again. |
| "Perplexus is not here" | Open a new chat in your agent and send the wake line. |
| The agent has no `wait_for_turn` tool | Check the path in its MCP settings, then close the agent completely and open it again. |
| He stops in the middle | Send the wake line in a new chat. He gets the same turn again. |
| "Port 8795 is not available" | Another program is using it. Press Enter to accept the number the launcher suggests, or type your own. See [Changing the port](#changing-the-port). |
| You want to start from zero | Close the game and delete the `app/data` folder. |

## Changing the port

You normally don't need to. The game uses port 8795, and the launcher asks for another number only if a different program is already using that one.

To change it yourself, close the game, open `port.txt`, replace the number with another one from 1024 to 65535, save it, and start the game again. The game and the AI connection both read this file, so there is nothing to change in your AI agent. If the file is missing or the number can't be used, the game uses 8795.

Your browser keeps settings separately for each port, so you may need to enter your name and movement speed again. Saved games are not affected.

## What's in the folder

| Path | What it is |
| --- | --- |
| `Start Perplexus.bat` | Starts the server and opens the game |
| `Perplexus v1.html` | The game: graphics, sound, mazes, minions |
| `port.txt` | The port number. See [Changing the port](#changing-the-port) |
| `app/port.cjs` | Reads the port number and checks that it is free |
| `app/server.cjs` | Local server. Serves the game and passes turns to Perplexus |
| `app/bridge.cjs` | The MCP server your AI agent starts |
| `app/perplexus.md` | Who Perplexus is and how he plays |
| `app/menu.js` | The parts he can build a level from |
| `app/plan.cjs`, `app/clinic.cjs`, `app/asks.cjs` | Check his levels, his readings and his questions |
| `library/espeakng/` | His voice, eSpeak NG |
| `library/images/` | The picture in the manual |
| `MANUAL.md` | The gameplay manual |

Created while you play, on your computer only: `app/data/` (saved games and his questions) and `telemetry/` (logs of recent games). Git ignores both.

The server listens on 127.0.0.1 only, so other computers can't reach it. The game itself makes no internet connections.

## Credits

Created by Noseman. The code was written with Perplexity Computer and Grok Build.

## License

Copyright (C) 2026 Noseman

Perplexus is free software under the [GNU General Public License, version 3](LICENSE). It comes with no warranty.

It includes eSpeak NG, under the GNU General Public License, version 3 or later. See [library/espeakng/README.md](library/espeakng/README.md).
