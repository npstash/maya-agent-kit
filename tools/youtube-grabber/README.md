# youtube-grabber

An MCP server on stdio. It downloads the audio, or the audio and the video, of a YouTube video into one file.
It uses [yt-dlp](https://github.com/yt-dlp/yt-dlp) and ffmpeg.

## Tool `youtube_grab`

| Parameter | Value |
| --- | --- |
| `url` | The URL of one video. The tool ignores a playlist in this URL. It refuses a playlist or channel URL. |
| `mode` | `audio`: MP3, 192 kbps. `original`: the original audio stream without a conversion, usually Opus in WebM. `video`: MP4, maximum 1080p. |
| `output_dir` | Optional. The output folder. A relative path starts at the repository root. |

- The result is the absolute path of the file.
- The file name is `<title> [<video id>].<extension>`.
- The default output folder is `.local_assets/youtube-grabber/` in the repository root.
  The repository root is the first folder with a `.git` entry, from the working folder upwards.
- If the working folder is not in a repository, the server does not start.
- In mode `video`, the tool selects H.264 and AAC. If they are not available, the tool selects the best
  streams to a maximum of 1080p. It puts the streams into an MP4 file.
- After a failure, yt-dlp keeps the partial files in the output folder. The next download of the same video
  continues from them.

## Runtime

- `run.sh` makes the runtime in `.venv/` and starts the server. `run.sh --output-dir DIR` sets the default
  output folder.
- [requirements.txt](requirements.txt) pins yt-dlp and its dependencies. Deno comes from PyPI and runs the
  JavaScript of YouTube.
- If `ffmpeg` and `ffprobe` are on the `PATH`, the tool uses them. Else, on Linux x86_64 and aarch64, the
  tool downloads a pinned static build of [BtbN/FFmpeg-Builds](https://github.com/BtbN/FFmpeg-Builds) into
  `.local_assets/ffmpeg/` of the tool folder. It checks the SHA-256 of the archive. On macOS, install ffmpeg with
  `brew install ffmpeg`.
- YouTube changes often. If downloads fail, update the yt-dlp version in `requirements.txt`.

## Client setup

```json
{
  "mcpServers": {
    "youtube-grabber": { "type": "stdio", "command": "maya/tools/youtube-grabber/run.sh" }
  }
}
```

## Tests

- `run.sh test` runs the static analysis and the unit tests.
- `run.sh test -m target` runs the target tests. They download a short video from YouTube.

## Source layout

- [src/server.py](src/server.py), [src/grabber.py](src/grabber.py), [src/ffmpeg.py](src/ffmpeg.py)
