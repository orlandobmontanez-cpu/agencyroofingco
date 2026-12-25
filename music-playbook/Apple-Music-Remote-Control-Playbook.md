---
title: "Apple Music Remote-Control Playbook"
subtitle: "How a cloud Claude session cleaned up, tagged and extended Orlando's Apple Music library on his MacBook Air (Dec 24, 2026)"
---

# 1. What this is

This is a map for any future Claude session, or any other AI assistant, that needs to manage Orlando's Apple Music library remotely. It explains:

- the setup that made remote control possible
- the tools and methods that worked, and the traps that wasted time
- every change made on Dec 24, 2026, and how each was done
- how to repeat or extend the work: a workout playlist, tagging new songs, more mashups

**Hand-off note for the next Claude:** read sections 2 to 4 before touching anything. Every working technique is in section 4. Section 6 lists the mistakes to avoid.

# 2. The setup (what access was used)

| Piece | What it is | Notes |
|---|---|---|
| Claude Code cloud session | Claude running in a cloud container, started from the Claude app | The container itself never touched the music. All music work ran on the Mac. |
| Remote Control | Claude desktop app on the Mac: Settings > Claude Code > Remote Control | Lets a cloud session attach to one shared folder on the Mac. |
| Attached folder | `~/Music` on the computer **Orlandos-MacBook-Air** | Requested with `list_computer_folders` then `request_computer_folder`. Orlando approves each request. |
| Running commands on the Mac | Bash / Read / Write with `_host: orlandos-macbook-air` | The shell is zsh and the home folder is `/Users/agencyroofingco.` (note the trailing dot). Foreground commands time out at about 2 minutes, so long jobs ran in the background. |
| Accessibility permission | macOS System Settings > Privacy & Security > Accessibility, entry **"claude"** (the Claude Code helper app) | Needed for clicking and keystrokes through System Events. It may need re-approval after a Claude update. |
| Network from the Mac | Normal home internet | Used for Apple's public catalog lookup (`itunes.apple.com`). The cloud container cannot reach that site, so it must run on the Mac. |

**Skills and repos:** no Claude skills were needed. The GitHub repo `agencyroofingco` was attached to the session but not used for the music work. This playbook was written there only so it could be exported. One saved memory note helped: how to control the Mac (clicking, screenshots, and fixing Accessibility error 1002).

**Connectors:** none. Spotify was considered and dropped because Orlando uses Apple Music.

**Software installed:** one private Python environment at `~/Music/.bpm-tool`, about 300 MB, holding `librosa` (audio tempo analysis). It was installed with `uv`, which was already on the Mac. Nothing system-wide was changed.

# 3. What was achieved

The library went from 12,595 songs to 12,068, with nothing outside the approved plan removed.

| # | Task | Result |
|---|---|---|
| 1 | Lengthen the 24 mood playlists | 3 tempo- and feel-matched songs added to each (72 total), taken from the existing library |
| 2 | Lengthen the 13 personal playlists | 5 songs added to each (65 total) |
| 3 | Remove duplicates | 203 duplicate copies removed; the best copy was kept (playable, in curated playlists, best quality, most plays) |
| 4 | Junk-named duplicates | 114 removed (for example "Track 7" that was really Adema "Until Now") |
| 5 | Clips under 45 seconds | 171 removed |
| 6 | Broken "no longer available" songs | 42 removed |
| 7 | Playlist safety | 132 add-backs: wherever a removed copy was in a playlist, the kept copy was put in its place |
| 8 | Number-prefixed names | 7 renamed ("05 - Stricken" became "Stricken") |
| 9 | Genres | 175 messy labels merged into 21 clean ones; 714 blank or "Unknown" genres filled from the artist's other songs |
| 10 | Years | 271 filled from the album, plus more from Apple's catalog |
| 11 | Extra spaces | 429 song, artist and album names trimmed, plus 8 playlist names ("Main mix " became "Main mix") |
| 12 | Junk names fixed from Apple's catalog | 125 songs renamed to their real titles, matched by track number and exact length (J-Lo *On the 6*, Hoobastank, Crystal Method, John Mayer, Biggie and more) |
| 13 | Real BPM | 8,678 songs tagged with tempo measured from the audio files |
| 14 | Album covers | Every song file checked; none were missing a cover |
| 15 | Discovery playlists | 8 new playlists (about 300 songs) built from never-played songs, sorted by rising BPM: Dust off., Bass in the trunk., Turn it up, skate., Heavy hands., Slow burn., Deep cuts., Back roads., Night drive. |
| 16 | Mashup playlist | "Mashup madness.", 34 tracks: 33 added from the Apple Music catalog plus 1 from the library |

**Left alone on purpose:** about 145 junk-named songs with no catalog match (Elvis *'56*, Dave Matthews *Live at Fossum Field*, Digable Planets and others). Orlando said they're fine.

**Backup:** `~/Music/Music cleanup backup 2026-12-24.tsv` lists every removal and rename with its title, artist, album, file path and playlists.

# 4. How it was done (techniques that work)

## 4.1 Reading the library fast

Use JavaScript for Automation (JXA) and fetch whole columns at once, which is fast for 12,000+ songs:

```
osascript -l JavaScript -e 'const t=Application("Music").libraryPlaylists[0].tracks;
const f=["persistentID","name","artist","album","genre","year","bpm","playedCount","duration","cloudStatus"];
const c=f.map(k=>t[k]()); let o=[]; for(let i=0;i<c[0].length;i++) o.push(c.map(x=>String(x[i])).join("\t")); o.join("\n")' > meta.tsv
```

- File locations: `Application("Music").libraryPlaylists[0].fileTracks.location()`.
- Playlists: `Application("Music").userPlaylists()`. Skip `specialKind()!=="none"` and `smart()` ones.
- Then analyze the TSV with Python (`python3 -I`).

## 4.2 Editing many songs (names, genres, years, BPM)

**Important:** index positions shift while you edit. Map each persistent ID to the **database id** and use `tracks.byId()`:

```
const lib=Application("Music").libraryPlaylists[0];
const ids=lib.tracks.persistentID(), dbs=lib.tracks.id(); const idx={}; ids.forEach((x,i)=>idx[x]=dbs[i]);
lib.tracks.byId(idx[pid]).genre="Rock";   // also name, year, bpm, trackNumber
```

Write a JSON plan first, then apply it in a background job that logs progress. About 6,000 edits took about 4 minutes.

## 4.3 Adding library songs to a playlist

```
lib.tracks.byId(dbid).duplicate({to: Application("Music").userPlaylists.byName("Running")})
```

New playlist: `Application("Music").make({new:"userPlaylist", withProperties:{name:"Name."}})`.
Note that several playlist names end with a period, which is Orlando's naming style.

## 4.4 Removing songs from the library (the tricky one)

`delete` through scripting **hangs**, because Music shows a hidden prompt: *"Move to Trash or Keep File?"* What worked was one song at a time:

1. Send the delete with `ignoring application responses`.
2. Use System Events to click **"Keep File"** in any Music window.
3. Re-count by persistent ID to confirm it's gone.

The script was `/tmp/arc_music/del_loop.applescript`, at about 20 songs a minute. Before deleting, always:

- write the backup TSV;
- add the kept copy to any playlist the removed copy was in, because deleting removes a song from all playlists.

**Warning:** when several prompts stack, a plural "Keep Files" version appears, and 48 files went to the Trash. Click both "Keep File" and "Keep Files", and confirm files still exist afterwards.

## 4.5 Real titles from Apple's catalog

Apple's public lookup works from the Mac with no key:

- `https://itunes.apple.com/search?term=ARTIST+ALBUM&entity=album&limit=8`
- `https://itunes.apple.com/lookup?id=COLLECTION_ID&entity=song` gives the tracklist with track numbers and lengths.

Match a song when the track number is the same and the length is within 5 seconds. Songs with no track number need a unique length match within 3 seconds. Only accept an album where at least 60% of the songs match. **Reject** single-song albums where the catalog artist differs (that's how one song got matched to *Hamilton*). Wait about 3 seconds between requests.

## 4.6 Measuring real BPM

`~/Music/.bpm-tool/bin/python /tmp/arc_music/bpm.py <files.tsv> <out.tsv>` does the following:

1. Decodes each file with the built-in macOS `afconvert` to 22 kHz mono WAV.
2. Loads 90 seconds starting at 0:20 with librosa.
3. Computes the onset strength (median aggregate) and runs `librosa.feature.tempo`.
4. Folds the result into 75–165 BPM.

It runs 8 processes in parallel and handles about 8,800 songs in about 8 minutes. Accuracy was checked against known songs (Seven Nation Army 123, Sweet Child O' Mine 125). Half or double readings are folded. Results are written with `track.bpm = n`.

## 4.7 Adding songs that are NOT in the library (Apple Music catalog)

AppleScript cannot add catalog songs directly. Drive the app instead:

1. `open location "music://music.apple.com/us/song/<trackId>"`. Music opens the album page with that song selected. Get the trackId from the catalog search in 4.5.
2. With System Events, find `table` "track list" inside the scroll area "album details" (in `splitter group 1 of window 1`), then the row where `selected` is true.
3. Click that row's **"More"** button, then **Add to Playlist** > *playlist name*. The same menu also has **Add to Library**.

The script is `/tmp/arc_music/addsel.applescript "<playlist name>"`, looped by `mash_loop.sh`, at about 8 seconds per song. **The Song menu in the menu bar does NOT work** for this, because it greys out.

## 4.8 Seeing the screen

- Screenshot: `screencapture -x /tmp/x.png && sips -Z 1400 /tmp/x.png`, then Read the image.
- Hide the Claude window first if it covers Music: `tell application "System Events" to set visible of process "Claude" to false`.

# 5. How to do the next jobs

**Workout playlist (pending):**

- Use the real BPM: running suits 150–175, lifting 85–110 or 125–140.
- Pick by genre and energy. Order by rising BPM, with no more than 2 songs per artist.
- Or make a smart playlist: File > New > Smart Playlist > *Beats Per Minute is in the range* 150 to 170.

**New songs added later:**

1. Export the new songs' file paths (4.1).
2. Run bpm.py on them (4.6).
3. Write the BPMs back.
4. Map their genres with the same merge table (`~/Music/claude-music-tools/tidy.py`).

**More catalog songs:** search the catalog (4.5), then add them with 4.7.

**Approvals:** each command on the Mac asks Orlando to approve it. Choosing **"Always allow"** for the Music folder makes long jobs smooth. Don't plan approval-heavy work while he's driving.

# 6. Mistakes to avoid (learned the hard way)

- Foreground commands on the Mac stop at about 2 minutes. Run long jobs in the background, log to a file, and poll the file. A background job gives no notice when it finishes.
- Never edit songs by list index during a long loop. Use `byId` (4.2). Index edits failed 6,058 times before this fix.
- A delete that "fails" may just be slow. Re-check the whole library against the plan before retrying.
- Don't type Orlando's Mac password, and don't approve password prompts for him. Finder asked for one when restoring the Trash, and the prompt was cancelled.
- Catalog matches for albums where he has only one song are unreliable unless the artist matches.
- Some "junk-looking" names are real titles: 3005, 1963, 1517, YSIV, DARE.
- BPM is 0 for streaming-only songs, which have no file to measure.

# 7. Where the files are

| File | Location | Lasts? |
|---|---|---|
| Removal and rename backup | `~/Music/Music cleanup backup 2026-12-24.tsv` | Yes |
| BPM tool | `~/Music/.bpm-tool/` | Yes (delete it to free 300 MB) |
| All working scripts and data | `~/Music/claude-music-tools/` (24 files, saved Dec 24) | Yes. The originals in `/tmp/arc_music/` vanish on restart; use this folder. |
| This playbook | PDF in the Claude chat, Google Doc "Apple Music Remote-Control Playbook", and GitHub repo agencyroofingco (`music-playbook/`) | Yes |

The key scripts, now in `~/Music/claude-music-tools/` (paths in section 4 say `/tmp/arc_music/`, read them as this folder):

| Script | Purpose | Section |
|---|---|---|
| `del_loop.applescript` | Safe delete | 4.4 |
| `apply_tidy.js` | Bulk edits | 4.2 |
| `junkfix.py` | Catalog title matching | 4.5 |
| `bpm.py` | Tempo measurement | 4.6 |
| `addsel.applescript` and `mash_loop.sh` | Catalog adds | 4.7 |
| `tidy.py` | Genre merge table | 5 |
