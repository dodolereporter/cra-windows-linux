"""Safe Browsing's lists with Yor's own Google key, which nothing else in Chromium gets: with a key for all of it (Chromium's
google_api_key) the services of Google's that Yor leaves alone would start. The key is never in the repository: the machine that
builds the engine has it in a file, and without one the engine is built as before, with no lists. For apply-desktop.py."""
import os
import pathlib
import re

DB = "components/safe_browsing/core/browser/db/"
HEADER = DB + "cra_key.h"
KEY_FILE = pathlib.Path(os.environ.get("YOR_SAFE_BROWSING_KEY", "~/yor-cle-google.txt"))


def key(file: pathlib.Path = KEY_FILE) -> str:
    file = file.expanduser()
    text = file.read_text().strip() if file.is_file() else ""
    if text and not re.fullmatch(r"AIza[0-9A-Za-z_-]{35}", text):
        raise SystemExit(f"apply-desktop.py: {file} doesn't hold a Google key and nothing else")   # not its text
    return text


def header(text: str) -> str:
    return ('// Written by engine/chromium/safe_browsing_edits.py.\n#ifndef CRA_SAFE_BROWSING_KEY_H_\n#define CRA_SAFE_BROWSING_KEY_H_\n\n#include <string>\n\n'
            f'namespace safe_browsing {{\ninline std::string CraKey() {{\n  return "{text}";\n}}\n}}  // namespace safe_browsing\n\n#endif  // CRA_SAFE_BROWSING_KEY_H_\n')


def _asks(name: str) -> list[tuple[str, str, str]]:
    include = f'#include "{DB}{name}.h"\n'
    return [(f"{DB}{name}.cc", include, f'{include}#include "{HEADER}"\n')]


EDITS = [
    *_asks("sb_protocol_config"),
    (DB + "sb_protocol_config.cc", "                          google_apis::GetAPIKey(),\n", "                          CraKey(),\n"),
    *_asks("v5_update_protocol_manager"),
    (DB + "v5_update_protocol_manager.cc", "  auto api_key = google_apis::GetAPIKey();\n", "  auto api_key = CraKey();\n"),
    *_asks("v5_search_hashes_util"),
    (DB + "v5_search_hashes_util.cc", "  auto api_key = google_apis::GetAPIKey();\n", "  auto api_key = CraKey();\n"),
    # "Turn on enhanced protection" sends every address to Google: offered neither on this warning nor on a certificate's.
    ("chrome/browser/safe_browsing/interstitials/chrome_safe_browsing_blocking_page_factory.cc",
     "          true,   // is_enhanced_protection_message_enabled\n", "          false,  // is_enhanced_protection_message_enabled\n"),
    ("components/security_interstitials/content/ssl_blocking_page_base.cc",
     "      can_show_enhanced_protection_message_(\n          can_show_enhanced_protection_message) {}", "      can_show_enhanced_protection_message_(false) {}"),
]
