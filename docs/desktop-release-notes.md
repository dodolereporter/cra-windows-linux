A beta of Yor for Linux and Windows, for testing. Yor was called Cra until alpha 4. Expect bugs, and keep your other browser. x86-64 only.

| System | File | Install |
|---|---|---|
| Windows 10 and 11 | `Yor-Setup-….exe` | open it; Windows warns about an unknown publisher, as it isn't signed: More info ▸ Run anyway |
| Debian, Ubuntu, Mint | `.deb` | `sudo apt install ./yor-browser_*.deb` |
| Fedora, openSUSE | `.rpm` | `sudo dnf install ./yor-browser-*.rpm` |
| Arch, Manjaro | `.pkg.tar.zst` | `sudo pacman -U yor-browser-*.pkg.tar.zst`; it asks to take `cra-browser` away: yes |
| Others | `.AppImage` | make it executable, then open it |
| Without installing for everyone | `yor-linux-x64.tar.zst` | unpack it and run `yor/install.sh` |

From an older version: install it over yours. Your data stays, also when Yor is uninstalled, unless you tick the uninstaller's box. To import from another browser at any time: the ⋯ menu ▸ Import from Another Browser…. Yor says when a version is out. The Windows installer's copy, the AppImage and the folder install it by themselves; the `.deb`, `.rpm` and Arch packages on a click, with your password.

New in this one, for those who have beta 3:

- **Tidy.** With six Today tabs or more, the broom beside Clear sorts them into groups: by the subject they share, the kind of site, or the site. It follows rules on your computer, without AI, and <kbd>Ctrl</kbd> <kbd>Z</kbd> takes the groups back. Settings turns it off.
- **Window buttons where you want them**: at the top right, hidden until you need them, or in the sidebar. One setting, *Window buttons*. On Linux they are now your desktop's own. The hidden title bar is [JTCHE](https://github.com/JTCHE)'s idea and first version.
- **On Windows, the translucent sidebar shows the desktop** through the window, by [JTCHE](https://github.com/JTCHE).
- **A warning before a dangerous site.** Yor now has Google's lists of phishing and malware, and compares the addresses you open with them on your computer. Google is only asked, with a part of an address's fingerprint, when one looks like an address on the lists. After a first start the lists take a few minutes to come.
- **Closer to the Mac, everywhere.** Menus, the + menu, popovers, dialogs, the sidebar, Settings with its pictures, Boosts, the import window and drag and drop were compared with Cra's one by one and drawn again: sizes, colours and motion.
- **Cra's latest changes are in**: a video's subtitles in its Picture in Picture window, uBlock Origin shared with your other profiles, an address of your own for the sites Tab searches, outlined shapes in captures, page colours in Reader, and agents that keep Yor's tools when it restarts.
- **Fixed:** the top half of the favorites didn't take clicks, and swipes with two fingers on the sidebar went by a guess instead of your fingers. [JTCHE](https://github.com/JTCHE) fixed two more: on Windows, Yor opened behind another window stayed blank, and a link in History could bring out a hidden window.

[What beta 3 brought](https://github.com/yorbrowser/yor/releases/tag/desktop-v0.1.0-beta.3).

Known gaps: the Windows installer isn't signed, there is no ARM version, there are no AI features, and Chromium's own speech recognition is off, as it would fetch its models from Google. Netflix plays on Linux; on Windows, and Disney+ on both, it is untried.
Tell us what breaks in the issues, or on [Discord](https://discord.gg/dT5fgt6yVk).
