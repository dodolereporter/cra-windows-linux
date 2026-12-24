"""scripts/desktop-release-flags.sh: 1.0.0 isn't published as a prerelease, or no 1.0.0 would ever update to 1.0.1."""
import pathlib
import subprocess
import unittest

REPO = pathlib.Path(__file__).resolve().parent.parent


def flags(version):
    done = subprocess.run([REPO / "scripts/desktop-release-flags.sh", version], capture_output=True, text=True)
    return done.stdout.split() if done.returncode == 0 else None


class ReleaseFlags(unittest.TestCase):
    def test_only_alphas_and_betas_are_prereleases(self):
        self.assertEqual(flags("1.0.0"), ["--latest"])
        self.assertEqual(flags("0.1.0-beta.4"), ["--prerelease", "--latest=false"])
        self.assertIsNone(flags("desktop-v1.0.0"))

    def test_the_workflow_asks_it(self):
        text = (REPO / ".github/workflows/desktop-release.yml").read_text()
        create = next(line for line in text.splitlines() if "gh release create" in line)
        self.assertNotIn("--prerelease", create)
        self.assertIn('$(scripts/desktop-release-flags.sh "${VERSION#desktop-v}")', create)


if __name__ == "__main__":
    unittest.main()
