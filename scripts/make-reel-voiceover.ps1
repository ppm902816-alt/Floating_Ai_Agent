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

$voDir = Join-Path $env:TEMP 'ganpat-reel-vo'
New-Item -ItemType Directory -Force -Path $voDir | Out-Null

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$voices = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices
$chosenVoice = $voices | Where-Object { $_.DisplayName -like '*Mark*' } | Select-Object -First 1
if (-not $chosenVoice) {
  $chosenVoice = $voices | Where-Object { $_.Language -like 'en-*' } | Select-Object -First 1
}
if ($chosenVoice) {
  $synth.Voice = $chosenVoice
  Write-Host "[ReelVO] Using voice: $($chosenVoice.DisplayName) ($($chosenVoice.Language))"
}

$steps = @(
  @{ id = '01'; start = 0.25;  maxDur = 4.9; text = 'Want a 3D AI companion on Windows? Here is how to install Ganpat from GitHub.' },
  @{ id = '02'; start = 5.75;  maxDur = 5.9; text = 'Step one: Check Node JS, open Windows Terminal, and git clone the Floating AI Agent repository.' },
  @{ id = '03'; start = 12.25; maxDur = 5.9; text = 'Step two: Run npm install to fetch dependencies, then npm run build to compile the app.' },
  @{ id = '04'; start = 18.75; maxDur = 4.9; text = 'Step three: Type npm start to launch Ganpat transparently over your Windows desktop.' },
  @{ id = '05'; start = 24.25; maxDur = 5.9; text = 'Step four: Click plus, open Settings, paste your free Google Gemini key, and hit Connect Live.' },
  @{ id = '06'; start = 30.75; maxDur = 6.7; text = 'Press Control Shift M to talk in English, Hindi, or Marathi. Save this reel and clone from GitHub!' }
)

$stepFiles = @()

foreach ($st in $steps) {
  $rawWav = Join-Path $voDir "raw_$($st.id).wav"
  $fitWav = Join-Path $voDir "fit_$($st.id).wav"
  $trimWav = Join-Path $voDir "trim_$($st.id).wav"

  $ssml = @"
<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">
  <prosody rate="1.15" pitch="+3%">$($st.text)</prosody>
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

  & $ffmpeg -y -i $rawWav -af "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.06:start_threshold=-45dB,areverse,aresample=44100" -ac 2 $trimWav -loglevel error
  $dur = [double]((& $ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 $trimWav).Trim())

  $afChain = "highpass=f=90,acompressor=threshold=-15dB:ratio=3.2:attack=7:release=110,volume=1.65"
  if ($dur -gt $st.maxDur) {
    $tempo = [Math]::Min(1.45, [Math]::Round(($dur / $st.maxDur) + 0.02, 3))
    $afChain = "atempo=$tempo,$afChain"
    Write-Host ("   Step {0}: trimmed {1:N2}s > {2:N2}s -> atempo={3}" -f $st.id, $dur, $st.maxDur, $tempo)
  } else {
    Write-Host ("   Step {0}: duration {1:N2}s (fits {2:N2}s slot)" -f $st.id, $dur, $st.maxDur)
  }

  & $ffmpeg -y -i $trimWav -af $afChain -ar 44100 -ac 2 $fitWav -loglevel error
  $stepFiles += @{
    id = $st.id
    startMs = [int][Math]::Round($st.start * 1000)
    path = $fitWav
  }
}

$synth.Dispose()

$ambientWav = Join-Path $env:TEMP 'ganpat-reel-audio.wav'
if (-not (Test-Path $ambientWav)) {
  python (Join-Path $PSScriptRoot 'make-reel-audio.py')
}

$outVoicedWav = Join-Path $env:TEMP 'ganpat-reel-voiced.wav'

$ffmpegArgs = @('-y', '-i', $ambientWav)
$delayLabels = @()
for ($i = 0; $i -lt $stepFiles.Count; $i++) {
  $sf = $stepFiles[$i]
  $ffmpegArgs += @('-i', $sf.path)
  $idx = $i + 1
  $delayLabels += "[$idx`:a]adelay=$($sf.startMs)|$($sf.startMs)[vo$i]"
}

$voRefs = (0..($stepFiles.Count - 1) | ForEach-Object { "[vo$_]" }) -join ''
$filterComplex = ($delayLabels -join '; ') +
  "; ${voRefs}amix=inputs=$($stepFiles.Count):normalize=0,apad=whole_dur=38,asplit=2[vo_sc][vo_mix]; " +
  "[0:a]volume=0.52[bg]; " +
  "[bg][vo_sc]sidechaincompress=threshold=0.02:ratio=6:attack=22:release=280[bg_ducked]; " +
  "[bg_ducked][vo_mix]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[out]"

$ffmpegArgs += @('-filter_complex', $filterComplex, '-map', '[out]', '-t', '38.0', '-ar', '44100', '-ac', '2', $outVoicedWav, '-loglevel', 'error')

& $ffmpeg @ffmpegArgs
if ($LASTEXITCODE -ne 0) { throw "ffmpeg audio mix failed with exit code $LASTEXITCODE" }

Copy-Item -Force $outVoicedWav $ambientWav
Write-Host "[ReelVO] Mixed Instagram Reel audio ready -> $ambientWav"
