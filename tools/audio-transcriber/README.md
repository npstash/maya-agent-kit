# audio-transcriber

An MCP server on stdio. It transcribes an audio file with a transcription service that has the
[OpenAI transcription API](https://platform.openai.com/docs/api-reference/audio/createTranscription),
e.g. gustav_audio_service.

## Tool `transcribe_audio`

| Parameter | Value |
| --- | --- |
| `path` | The audio file. A relative path starts at the repository root. The service decodes the format. |
| `model` | Optional. The ID of a model or an alias from `list_transcription_models`. Default: `--model` of `run.sh`. |
| `language` | Optional. An ISO 639-1 code. It forces the language. Without it, the service detects the language. |
| `prompt` | Optional. Vocabulary for the model, if the model supports it. |
| `priority` | Optional. `true` puts the request before the normal requests of the service. Default: `false`. |
| `audio_preprocessing` | Optional. `true` transcribes only the speech parts. Without it, the service default applies. |
| `speakers` | Optional. `none`, `identify` or `diarize`. |
| `save` | Optional. `true` writes the text into a file and gives its path in place of the text. Default: `false`. |

- The result has `text`, `path`, `language`, `duration`, `model` and `warnings`.
- `text` is the full transcript. With `save`, `text` is `null` and `path` is the absolute path of the text file.
- `model` lists the configuration of each model that did the work. A combined configuration gives two items.
  The list is empty when the service gives no `model`.
- `warnings` has the warnings of the service, e.g. `prompt_ignored`.
- The text file is `<audio file name>.txt`, e.g. `talk.mp3.txt`. A new file with the same name replaces it.
- The default folder of the text files is `.local_assets/audio-transcriber/` in the repository root.
  The repository root is the first folder with a `.git` entry, from the working folder upwards.
- `language`, `prompt`, `audio_preprocessing` and `speakers` go to the service only when the call gives them.
  `priority`, `audio_preprocessing` and `speakers` are extensions of gustav_audio_service. Other services can
  ignore them or refuse them.
- A request has no time limit. A long file can take minutes.

## Tool `list_transcription_models`

The tool gives the entries of `GET /v1/models` of the service with all their fields. Select the `model` of
`transcribe_audio` from it. For gustav_audio_service, the fields show the engine, the traits, and the two models
of a combined configuration.

## Errors

The tools give the error as text and do not retry:

- The service is not reachable: the error gives the URL of the service.
- The service answers with an error: the error gives the HTTP status, the error code, the URL and the message.
  E.g., a file that is too large gives `413 upload_too_large`.
- The text file cannot be written: the error gives the path. The transcript is not kept.

## Runtime

- `run.sh` makes the runtime in `.venv/` and starts the server.
- `run.sh --url URL` sets the base URL of the service, without `/v1`. It is necessary.
- `run.sh --model ID` sets the model for a call with no `model`. The default is the alias `default`.
- `run.sh --output-dir DIR` sets the folder of the text files. A relative path starts at the working folder.
- If the working folder is not in a repository, the server does not start.
- The server starts also when the service is not available.

## Client setup

```json
{
  "mcpServers": {
    "audio-transcriber": {
      "type": "stdio",
      "command": "maya/tools/audio-transcriber/run.sh",
      "args": ["--url", "http://127.0.0.1:38445"]
    }
  }
}
```

## Tests

`run.sh test` runs the unit tests and the type check. The tests use a mock of the HTTP API.

## Source layout

- [src/server.py](src/server.py): the MCP server and its tools.
- [src/client.py](src/client.py): the client of the transcription API.
