# Icons: notice

The shapes in `svg/` are from [Lucide](https://lucide.dev) 1.92.0 (`lucide-static` on npm), used under the ISC licence. The full licence, including the notice for the icons Lucide took from Feather (MIT), is in [`LICENSE-lucide`](LICENSE-lucide).

What hyperdesign changed: the default stroke is 1.75 on the 24 grid instead of 2, and the class names and comments are removed. The paths are Lucide's.

To add an icon, copy its SVG from the same Lucide version into `svg/`, add its name to a group in `groups.json`, and run `python3 tools/build_icons.py`.
