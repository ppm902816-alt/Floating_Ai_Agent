$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType=WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Invoke-WinRtAsync($WinRtOp, [Type]$ResultType) {
  $netTask = $asTaskGeneric.MakeGenericMethod($ResultType).Invoke($null, @($WinRtOp))
  $netTask.Wait(-1) | Out-Null
  return $netTask.Result
}

$ffmpeg = Join-Path $env:LOCALAPPDATA 'NeonClipping\ffmpeg\bin\ffmpeg.exe'
$ffprobe = Join-Path $env:LOCALAPPDATA 'NeonClipping\ffmpeg\bin\ffprobe.exe'
if (-not (Test-Path $ffmpeg)) { throw "ffmpeg.exe not found at $ffmpeg" }

$voDir = Join-Path $env:TEMP 'ganpat-vo'
New-Item -ItemType Directory -Force -Path $voDir | Out-Null

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$voices = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices
$chosenVoice = $voices | Where-Object { $_.DisplayName -like '*Mark*' } | Select-Object -First 1
if (-not $chosenVoice) {
  $chosenVoice = $voices | Where-Object { $_.Language -like 'en-*' } | Select-Object -First 1
}
if ($chosenVoice) {
  $synth.Voice = $chosenVoice
  Write-Host "[Voiceover] Using voice: $($chosenVoice.DisplayName) ($($chosenVoice.Language))"
}

$chapters = @(
  @{ id = '01'; start = 0.25;  maxDur = 4.9; text = 'Meet Ganpat, your always-on-top 3D AI desktop companion powered by Gemini Live.' },
  @{ id = '02'; start = 5.75;  maxDur = 5.4; text = 'Speak in English, Hindi, or Marathi. Commands echo live in the frosted Aurora chat bar.' },
  @{ id = '03'; start = 11.75; maxDur = 6.4; text = 'Open folders in VS Code or File Explorer, edit lines, format code, and save hands-free.' },
  @{ id = '04'; start = 18.75; maxDur = 6.4; text = 'Read errors with Windows OCR, scroll any active window, search Chrome, and launch desktop apps.' },
  @{ id = '05'; start = 25.75; maxDur = 5.4; text = 'Use live webcam vision, edit desktop photos with AI, or generate brand new images.' },
  @{ id = '06'; start = 31.75; maxDur = 7.4; text = 'Customize themes, search bars, neck chains, backside emblems, greeting names, and gestures live in Model Studio.' },
  @{ id = '07'; start = 39.75; maxDur = 4.9; text = 'Say goodbye to trigger sleeping mode, or clone the repo on GitHub today.' }
)

$chapterFiles = @()

foreach ($ch in $chapters) {
  $rawWav = Join-Path $voDir "raw_$($ch.id).wav"
  $fitWav = Join-Path $voDir "fit_$($ch.id).wav"

  $ssml = @"
<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">
  <prosody rate="1.12" pitch="+2%">$($ch.text)</prosody>
</speak>
"@

  $stream = Invoke-WinRtAsync ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $size = [uint32]$stream.Size
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $null = Invoke-WinRtAsync ($reader.LoadAsync($size)) ([uint32])
  $bytes = New-Object byte[] $size
  $reader.ReadBytes($bytes)
  $reader.Dispose()
  $stream.Dispose()
  [System.IO.File]::WriteAllBytes($rawWav, $bytes)

  # Trim leading/trailing silence & measure duration
  $trimWav = Join-Path $voDir "trim_$($ch.id).wav"
  & $ffmpeg -y -i $rawWav -af "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.06:start_threshold=-45dB,areverse,aresample=44100" -ac 2 $trimWav -loglevel error

  $durStr = (& $ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 $trimWav).Trim()
  $dur = [double]$durStr

  $afChain = "highpass=f=90,acompressor=threshold=-16dB:ratio=3:attack=8:release=120,volume=1.55"
  if ($dur -gt $ch.maxDur) {
    $tempo = [Math]::Min(1.45, [Math]::Round(($dur / $ch.maxDur) + 0.02, 3))
    $afChain = "atempo=$tempo,$afChain"
    Write-Host ("   Ch {0}: trimmed {1:N2}s > {2:N2}s -> applying atempo={3}" -f $ch.id, $dur, $ch.maxDur, $tempo)
  } else {
    Write-Host ("   Ch {0}: duration {1:N2}s (fits {2:N2}s slot)" -f $ch.id, $dur, $ch.maxDur)
  }

  & $ffmpeg -y -i $trimWav -af $afChain -ar 44100 -ac 2 $fitWav -loglevel error
  $chapterFiles += @{
    id = $ch.id
    startMs = [int][Math]::Round($ch.start * 1000)
    path = $fitWav
  }
}

$synth.Dispose()

# Ensure base ambient soundtrack exists
$ambientWav = Join-Path $env:TEMP 'ganpat-demo-audio.wav'
if (-not (Test-Path $ambientWav)) {
  python (Join-Path $PSScriptRoot 'make-demo-audio.py')
}

$outVoicedWav = Join-Path $env:TEMP 'ganpat-demo-voiced.wav'

# Build ffmpeg filter graph: delay each chapter VO and mix cleanly with ambient bed (ducked via sidechaincompress)
$ffmpegArgs = @('-y', '-i', $ambientWav)
$delayLabels = @()
for ($i = 0; $i -lt $chapterFiles.Count; $i++) {
  $cf = $chapterFiles[$i]
  $ffmpegArgs += @('-i', $cf.path)
  $idx = $i + 1
  $delayLabels += "[$idx`:a]adelay=$($cf.startMs)|$($cf.startMs)[vo$i]"
}

$voRefs = (0..($chapterFiles.Count - 1) | ForEach-Object { "[vo$_]" }) -join ''
$filterComplex = ($delayLabels -join '; ') +
  "; ${voRefs}amix=inputs=$($chapterFiles.Count):normalize=0,asplit=2[vo_sc][vo_mix]; " +
  "[0:a]volume=0.45[bg]; " +
  "[bg][vo_sc]sidechaincompress=threshold=0.02:ratio=6:attack=25:release=320[bg_ducked]; " +
  "[bg_ducked][vo_mix]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[out]"

$ffmpegArgs += @('-filter_complex', $filterComplex, '-map', '[out]', '-t', '45.0', '-ar', '44100', '-ac', '2', $outVoicedWav, '-loglevel', 'error')

& $ffmpeg @ffmpegArgs
if ($LASTEXITCODE -ne 0) { throw "ffmpeg audio mix failed with exit code $LASTEXITCODE" }

Copy-Item -Force $outVoicedWav $ambientWav
Write-Host "[Voiceover] Mixed voiced soundtrack ready -> $ambientWav"
