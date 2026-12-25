The first stable version of Yor, for Linux and Windows, on x86-64: your tabs in a sidebar, spaces, pinned tabs, Split View and the command bar. It is free and open source.

| System | File | Install |
|---|---|---|
| Windows 10 and 11 | `Yor-Setup-….exe` | open it; Windows warns about an unknown publisher, as it isn't signed: More info ▸ Run anyway |
| Debian, Ubuntu, Mint | `.deb` | `sudo apt install ./yor-browser_*.deb` |
| Fedora, openSUSE | `.rpm` | `sudo dnf install ./yor-browser-*.rpm` |
| Arch, Manjaro | `.pkg.tar.zst` | `sudo pacman -U yor-browser-*.pkg.tar.zst`; it asks to take `cra-browser` away: yes |
| Others | `.AppImage` | make it executable, then open it |
| Without installing for everyone | `yor-linux-x64.tar.zst` | unpack it and run `yor/install.sh` |

From an older version: install it over yours. Your data stays, also when Yor is uninstalled, unless you tick the uninstaller's box. To import from another browser at any time: the ⋯ menu ▸ Import from Another Browser…. Yor says when a version is out. The Windows installer's copy, the AppImage and the folder install it by themselves; the `.deb`, `.rpm` and Arch packages on a click, with your password.

New in this one, for those who have beta 4:

- **Arc's exported file.** Arc stopped on December 22. If you kept the `.md` file of its *Export Data*, Yor makes your spaces, folders and tabs again from it, on Windows and Linux: the ⋯ menu ▸ Import from Another Browser… ▸ Arc's file. That file mixes favorites, pinned and today's tabs, so they all come as pinned tabs. Nothing you already have in Yor changes.
- **From Cra, the Mac browser Yor follows.** Its changes up to December 24: Yor's language, English or French, in Settings ▸ General; the routes of Air Traffic Control dragged into order; your favorites in the windows you make by dragging a tab out, if you turn it on in Settings ▸ Tabs & Links; and lighter, faster ad blocking.
- **Arc's Boosts on Windows.** The import from Arc brings them too, when Arc is still installed.

[What beta 4 brought](https://github.com/yorbrowser/yor/releases/tag/desktop-v0.1.0-beta.4): Tidy, the window buttons where you want them, and the warning before a dangerous site.

Known gaps: the Windows installer isn't signed, there is no ARM version, there are no AI features, and Chromium's own speech recognition is off, as it would fetch its models from Google. Netflix plays on Linux; on Windows, and Disney+ on both, it is untried.
Tell us what breaks in the issues, or on [Discord](https://discord.gg/dT5fgt6yVk).
