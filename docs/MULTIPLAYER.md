# Live multiplayer: architecture and deployment plan

The game today has no online play. Everything social runs on the player's device: duels against the AI, codes and
links shared by hand, replays and a history of duels. This document is the plan for adding live matches between
people, and ranked play, later. The code they need on the client is already written and tested (`src/net.ts`,
`tests/duel.test.ts`); what does not exist yet is a server. Nothing in the game pretends otherwise: no players or
rankings are simulated or shown.

## What a live match is

A live match is a duel, one side the infection and the other the defence, on one organ under standard conditions
(the organ's own energy, health and white cells; no shop, patient or career bonuses). It is played in **lockstep**:

- Both players, and anyone watching, run the **same deterministic simulation** (`src/sim.ts`, fixed steps of 1/60 s,
  all randomness seeded) from the **same starting state**.
- Only **commands** travel: the same actions a replay records (`src/replay.ts`'s `OPS`), each stamped with the
  simulation step it applies at.
- The infection may only `reinforce` and use an `ability`; the defence everything else (`SIDE_OPS` in `src/net.ts`).

Because the simulation is deterministic, a match's starting state and its list of stamped commands *are* the match:
the same data gives a replay, a spectator stream, a reconnection and an audit of the result.

## The server is the authority

Ranked play needs a referee that neither player controls. The server:

1. Creates the match's starting state (organ, seed, the planned outbreak or defence from the build phase) and sends it
   to both players (`start`).
2. Runs the simulation itself, in real time.
3. Checks every command as it arrives: from the side allowed to send it, legal in the game as it stands. The check
   runs on a copy of the game, so a command that fails changes nothing; the sender hears `refused` with the reason.
4. Stamps each accepted command `LEAD` steps (6, a tenth of a second) ahead of its own clock, so it reaches every
   client before it is due, and sends the accepted commands out each tick (`commands`, with the step they are
   good up to). A client never advances past that step, so it never has to roll back.
5. Decides the result (`end`) from its own copy. A client's view of the result is never trusted.

This is `MatchAuthority` in `src/net.ts`; `LockstepClient` is the player's side, and `localTransport` joins them in
memory for the tests (two players and a spectator kept in step, a cheating command refused, a dropped player brought
back with `resync`).

### Messages

| From | Message | Meaning |
|---|---|---|
| client | `command {op, args}` | A move. The server stamps it. |
| client | `resume {matchId, token, tick}` | Back after a drop: the last step the client has. |
| server | `start {matchId, side, token, state}` | The match begins: the starting state, and a token for reconnecting. |
| server | `commands {upTo, cmds}` | Accepted commands; the client may simulate up to `upTo`. |
| server | `refused {op, reason}` | A command that was not allowed. |
| server | `resync {tick, state, cmds}` | A whole state, for a client too far behind (or a late spectator). |
| server | `end {winner, reason}` | The result, as the server's simulation has it. |

All messages are JSON. Every message and stored match carries a protocol version (as the duel codes carry
`DUEL_VERSION`), and a server only pairs clients of the same game version, since a rule change changes the simulation.

## The service

`MatchService` in `src/net.ts` is the interface the game would call; a WebSocket implementation of it is the work to
do:

- `createRoom(side)` / `joinRoom(code)`: a private match against a friend, joined with a short room code.
- `quickMatch(ranked)`: matchmaking, by rating when ranked.
- `spectate(matchId)`: watch a match (a `resync`, then its `commands`).
- `reconnect(matchId, token, tick)`: back into a match after a dropped connection.

### Deployment

- **Match servers**: Node, running the game's own `src/sim.ts`, `src/replay.ts`, `src/attack.ts` and `src/net.ts`
  unchanged (they have no DOM). One process holds many matches; a match is about 60 small steps a second. WebSockets
  over TLS. Matches are sticky to one process; a lobby service routes a room code or match id to it.
- **Lobby and matchmaking**: a small HTTP and WebSocket service with a queue per mode and organ, pairing by rating
  band and widening the band the longer a player waits.
- **Accounts**: needed for ranked play only (casual rooms can be anonymous). Sign-in through an established provider;
  the game stores no passwords.
- **Storage**: a database for accounts, ratings, seasons and match records (the starting state and commands, which are
  small and replay exactly). Match records also let a disputed result be re-run.
- **Hosting**: the static game stays on GitHub Pages; the servers go on any host that runs Node and keeps WebSockets
  open (a container service in one region to start, more regions behind the lobby later).

### Ranked play

- Ratings: Glicko-2, computed only on the server from results its own simulation decided. Separate ratings for the
  infection and the defence, since the sides are not symmetric.
- Seasons: ratings soften toward the middle at the start of each, with a record of past seasons kept.
- Balance: the duel lab (`tests/balance/attackReport.ts`) keeps each organ near even before it is offered as ranked.
- Fair play: the server's checks make illegal moves impossible; the stored commands let a suspicious match be reviewed.

### Reconnection and lag

- A dropped player keeps their place for a grace period; the match runs on (their side plays no commands). On
  `resume` they get a `resync` and carry on. After the grace period the match is forfeited.
- Commands are stamped `LEAD` steps ahead, so ordinary latency is hidden. A player whose commands arrive late has them
  stamped later, never applied in the past.

### Later

- Co-operative defence: two defenders sharing an organ, each with half the energy, the same lockstep.
- Tournaments and spectating a featured match, built on `spectate`.

## What would change in the game

A "Live" entry on the Duels page, shown only once a `MatchService` is configured: rooms, quick match, ranked, and the
player's rating. Until then the Duels page says that live matches need a server, and offers only what works on the
device.
