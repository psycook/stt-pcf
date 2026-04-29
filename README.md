# Speech-to-Text PCF Control

A PowerApps Component Framework (PCF) virtual control that integrates Azure Cognitive Services Speech-to-Text directly into Power Apps canvas apps. The control provides real-time speech recognition with a polished, responsive UI featuring an animated equalizer visualizer, mic/stop toggle, and live timer — all rendered as a single pill-shaped SVG widget.

![Control Type](https://img.shields.io/badge/control-virtual%20(React)-blue)
![Framework](https://img.shields.io/badge/framework-PCF%20React-green)
![Azure](https://img.shields.io/badge/Azure-Speech%20Services-0078D4)

---

## Features

- **Real-time speech-to-text** — Continuous recognition via Azure Speech SDK with interim and final results
- **Responsive SVG UI** — Scales to any container size; pill-shaped widget with proportional button, timer, and wave visualizer
- **Equalizer animation** — 9-bar graphic equalizer animates organically when speech is detected; rests flat when listening; collapses to a single bar when idle
- **10 PCF events** — Full Azure Speech SDK lifecycle exposed to Power Fx formulas
- **3 output properties** — `SpeakingText` (interim), `SpokenText` (final), and `CurrentState` (lifecycle state)
- **External reset** — Toggle the `ResetSignal` property from another control to reset the component programmatically
- **Continuous dictation mode** — Optionally append new speech to existing text instead of clearing on each recording
- **Customisable colours** — Button and wave colors configurable via hex properties with safe blue defaults
- **Keyboard accessible** — `Enter` / `Space` to toggle recording; focus-visible ring

---

## Prerequisites

| Requirement | Details |
|---|---|
| **Azure Speech Services** | An Azure Cognitive Services Speech resource. You need the **subscription key** and **region** (e.g. `uksouth`, `eastus`). [Create one in the Azure portal](https://portal.azure.com/#create/Microsoft.CognitiveServicesSpeechServices). |
| **Node.js** | v18+ recommended (built with v24.7.0) |
| **Power Platform CLI** | `pac` CLI v2.6+ — install via `dotnet tool install --global Microsoft.PowerApps.CLI.Tool` or the VS Code Power Platform extension |
| **Power Apps environment** | A Dataverse environment with code components enabled (Settings → Features → Allow publishing of canvas apps with code components) |

---

## Project Structure

```
stt-pcf/
├── SpeechToText/
│   ├── ControlManifest.Input.xml   # Component manifest (properties, events, resources)
│   ├── index.ts                     # PCF lifecycle class (init, updateView, getOutputs, destroy)
│   ├── SpeechToTextComponent.tsx    # Main React component — orchestrates layout, SDK, state
│   ├── components/
│   │   ├── ActionButton.tsx         # Mic/stop SVG icon with proportional scaling
│   │   ├── TimerDisplay.tsx         # MM:SS timer (SVG text element)
│   │   └── WaveVisualizer.tsx       # 9-bar equalizer visualizer (3 modes)
│   ├── css/
│   │   └── SpeechToText.css         # Equalizer keyframe animations, container styles
│   └── generated/                   # Auto-generated types from manifest (do not edit)
├── images/
│   ├── stt_idle.svg                 # Reference design — idle state
│   └── sst_recording.svg           # Reference design — recording state
├── package.json
├── tsconfig.json
├── pcfconfig.json
└── stt-pcf.pcfproj
```

---

## Architecture

### Component Hierarchy

```
index.ts (PCF lifecycle class)
  └── SpeechToTextComponent.tsx (React orchestrator)
        ├── ActionButton.tsx      — Mic/stop toggle
        ├── TimerDisplay.tsx      — Recording elapsed time
        └── WaveVisualizer.tsx    — Equalizer bars
```

### How It Works

1. **`index.ts`** implements `ComponentFramework.ReactControl<IInputs, IOutputs>`. On `init()`, it enables container size tracking via `context.mode.trackContainerResize(true)`. On each `updateView()`, it reads all input properties from the context, constructs a props object, and returns `React.createElement(SpeechToTextComponent, props)`.

2. **`SpeechToTextComponent.tsx`** is a React functional component that:
   - Manages recording state (`isRecording`, `isRecognizing`, `elapsedSeconds`)
   - Creates and manages an Azure `SpeechRecognizer` instance with continuous recognition
   - Computes responsive SVG layout from `width` / `height` (proportional padding, button size, timer position, wave area)
   - Relays all SDK events back to the PCF host via callback props

3. **Azure Speech SDK integration** uses `SpeechConfig.fromSubscription()` with the provided key and region. Audio is captured from the default microphone via `AudioConfig.fromDefaultMicrophoneInput()`. The recognizer runs in continuous mode (`startContinuousRecognitionAsync` / `stopContinuousRecognitionAsync`) so it keeps listening until the user presses stop.

4. **Stale closure prevention** — All async SDK callbacks access props via `propsRef.current` (a ref updated on every render) rather than closing over stale props. The `isDestroyedRef` guard prevents state updates after unmount.

5. **Cleanup** — `disposeRecognizer()` detaches all event handlers first, nulls the ref, then calls `stopContinuousRecognitionAsync → close()` with try/catch at every level to handle already-disposed states.

---

## Azure Speech Services Integration

### Creating the Azure Resource

1. Go to the [Azure Portal](https://portal.azure.com)
2. Create a new **Speech** resource (Cognitive Services → Speech)
3. Choose your pricing tier (the **Free (F0)** tier provides 5 hours/month of speech-to-text)
4. After deployment, go to **Keys and Endpoint** and copy **Key 1** and the **Region**

### How the SDK Connects

The control uses the [`microsoft-cognitiveservices-speech-sdk`](https://www.npmjs.com/package/microsoft-cognitiveservices-speech-sdk) npm package (v1.49+). At runtime, the SDK opens a WebSocket connection to Azure's speech endpoints:

- `*.cognitiveservices.azure.com`
- `*.speech.microsoft.com`

These domains are declared in the manifest's `<external-service-usage>` block so Power Platform administrators can review and approve the external connections.

### Security Considerations

This control uses **key-based authentication** — the subscription key is passed as a plain-text input property. This is suitable for internal/enterprise apps where the key is stored in an environment variable or a secure configuration source. For public-facing applications, consider:

- Using Azure Active Directory token authentication instead
- Rotating keys regularly
- Restricting the Speech resource's network access via Azure Private Endpoints
- Using Power Automate to proxy the key from Azure Key Vault

### Supported Languages

Set the `Language` property to any [BCP-47 language tag](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=stt) supported by Azure Speech Services. Examples:

| Language | Code |
|---|---|
| English (US) | `en-US` |
| English (UK) | `en-GB` |
| French | `fr-FR` |
| German | `de-DE` |
| Spanish | `es-ES` |
| Japanese | `ja-JP` |
| Chinese (Mandarin) | `zh-CN` |

Default: `en-US`

---

## Properties Reference

### Input Properties

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `AzureSpeechKey` | SingleLine.Text | ✅ | — | Azure Speech Service subscription key |
| `AzureSpeechRegion` | SingleLine.Text | ✅ | — | Azure region (e.g. `uksouth`, `eastus`, `westeurope`) |
| `Language` | SingleLine.Text | ❌ | `en-US` | BCP-47 language code for recognition |
| `ButtonColor` | SingleLine.Text | ❌ | `#3366CC` | Hex colour for the mic/stop button |
| `WaveColor` | SingleLine.Text | ❌ | `#3366CC` | Hex colour for the equalizer bars |
| `ResetOnStart` | TwoOptions | ❌ | `true` | When `true`, clears `SpokenText` each time recording starts. When `false`, new speech appends to existing text (continuous dictation). |
| `ResetSignal` | TwoOptions | ❌ | `false` | Toggle this value to programmatically reset the control to idle and clear all text. The control reacts to the *change*, not the value itself. |

### Output Properties

| Property | Type | Description |
|---|---|---|
| `SpeakingText` | SingleLine.Text | Interim recognition text, updated in real-time while the user speaks. Clears when a phrase is finalised. |
| `SpokenText` | SingleLine.Text (bound) | Final accumulated recognised speech. Persists across recognition phrases. Can be bound to a Dataverse column. |
| `CurrentState` | SingleLine.Text | Current lifecycle state of the control. See [State Machine](#state-machine) below. |

### State Machine

The `CurrentState` output transitions through these values:

```
Idle → Starting → SessionStarted → Listening ⇄ Recognizing → Recognized → Listening
                                         ↓                        ↓
                                      Canceled                  Stopping → Idle
                                         ↓
                                       Error
```

| State | Meaning |
|---|---|
| `Idle` | Control is inactive, ready to record |
| `Starting` | SDK is initialising, connecting to Azure |
| `SessionStarted` | WebSocket session established |
| `Listening` | Microphone active, waiting for speech |
| `Recognizing` | Speech detected, interim results flowing |
| `Recognized` | A phrase has been finalised |
| `Canceled` | Recognition was cancelled (timeout, network, etc.) |
| `Error` | An error occurred (details shown in the control) |
| `Stopping` | User pressed stop, SDK is shutting down |
| `SessionStopped` | WebSocket session closed |

---

## Events Reference

All events are declared as PCF component events and can be handled in Power Fx via the control's event properties.

| Event | Fires When |
|---|---|
| `OnRecordingStarted` | User presses the mic button and recognition begins |
| `OnRecordingStopped` | User presses stop or recording ends |
| `OnRecognizing` | Interim speech result received (text is updating) |
| `OnSpeechRecognized` | A speech phrase is finalised |
| `OnSpeechStartDetected` | Audio containing speech is first detected |
| `OnSpeechEndDetected` | Speech audio is no longer detected |
| `OnSessionStarted` | Azure WebSocket session begins |
| `OnSessionStopped` | Azure WebSocket session ends |
| `OnCanceled` | Recognition is cancelled (timeout, mic lost, etc.) |
| `OnError` | A speech recognition error occurs |

---

## Building & Running Locally

### Install Dependencies

```bash
npm install
```

### Build

```bash
npm run build
```

### Test in Harness

```bash
npm start watch
```

This launches the PCF test harness at `http://localhost:8181` with hot reload. You can configure all input properties in the harness UI and test the control with your microphone.

> **Note:** The test harness requires a valid Azure Speech key and region to test actual speech recognition. The UI and animations work without credentials.

### Lint

```bash
npm run lint
```

---

## Deploying to Power Platform

### Option 1: Direct Push (Development)

Push directly to a connected development environment:

```bash
pac auth create --environment https://yourorg.crm.dynamics.com
pac pcf push --publisher-prefix yourprefix
```

### Option 2: Solution Packaging (Production)

For production deployment, package in a solution:

```bash
# Create a solution project (one-time)
mkdir Solution && cd Solution
pac solution init --publisher-name YourPublisher --publisher-prefix yourprefix

# Add the PCF control
pac solution add-reference --path ../

# Build the solution
dotnet build

# Import to your environment
pac solution import --path bin\Debug\Solution.zip
```

---

## Using in a Canvas App

### 1. Enable Code Components

In your environment: **Settings** → **Features** → **Allow publishing of canvas apps with code components** → **On**

### 2. Add the Control

1. Open your canvas app in Power Apps Studio
2. Click **Insert** → **Get more components** → **Code** tab
3. Find **SpeechToText** and add it
4. Draw the control on your screen — it will scale to whatever size you make it

### 3. Configure Properties

Set the required properties on the control:

```
SpeechToText1.AzureSpeechKey = "your-subscription-key-here"
SpeechToText1.AzureSpeechRegion = "uksouth"
SpeechToText1.Language = "en-GB"
```

Optionally customise the appearance:

```
SpeechToText1.ButtonColor = "#0078D4"
SpeechToText1.WaveColor = "#0078D4"
```

### 4. Read Output Values

Use the output properties in labels, text inputs, or formulas:

```
// Show what the user is currently saying (interim text)
Label_Speaking.Text = SpeechToText1.SpeakingText

// Show the final accumulated transcription
TextInput_Result.Text = SpeechToText1.SpokenText

// Show the current state
Label_State.Text = SpeechToText1.CurrentState
```

### 5. Handle Events

Respond to events in Power Fx:

```
// OnSpeechRecognized — save to a collection each time a phrase is finalised
SpeechToText1.OnSpeechRecognized = Collect(Transcriptions, {
    Text: SpeechToText1.SpokenText,
    Timestamp: Now()
})

// OnError — show a notification
SpeechToText1.OnError = Notify("Speech recognition error", NotificationType.Error)

// OnRecordingStopped — patch the final text to Dataverse
SpeechToText1.OnRecordingStopped = Patch(Notes, Defaults(Notes), {
    Content: SpeechToText1.SpokenText
})
```

### 6. Reset from Another Control

Add a button to reset the speech control:

```
// Button.OnSelect
UpdateContext({ resetToggle: Not(resetToggle) })
```

Then bind the control's `ResetSignal` property:

```
SpeechToText1.ResetSignal = resetToggle
```

Each press toggles the variable, which the control detects as a change and resets to idle, clearing all text.

### 7. Continuous Dictation

Set `ResetOnStart` to `false` to keep accumulating text across multiple recording sessions:

```
SpeechToText1.ResetOnStart = false
```

The user can press mic, speak, press stop, then press mic again — new speech appends to `SpokenText` rather than replacing it.

---

## Visual States

| State | Button | Timer | Wave |
|---|---|---|---|
| **Idle** | 🎤 Mic icon | `--:--` | Single flat bar |
| **Listening** | ⏹ Stop icon | `00:05` | 9 small resting bars |
| **Recognizing** | ⏹ Stop icon | `00:12` | 9 bars with equalizer animation |

The equalizer uses 9 independent CSS keyframe animations with different durations (0.70s–1.40s) and irregular amplitude patterns to create an organic graphic-equalizer effect. Each bar has its own unique animation, avoiding the predictable synchronized look of a simple sine wave.

---

## Technical Notes

- **Bundle size**: ~1.33 MB (mostly the Azure Speech SDK WebSocket client)
- **React version**: 16.14.0 (provided by the Power Platform host — not bundled)
- **Fluent UI**: 9.68.0 (declared as platform library)
- **Colour validation**: Hex format validated with `/^#([0-9A-Fa-f]{3}){1,2}$/`; invalid or empty values fall back to `#3366CC`
- **Minimum dimensions**: 120px × 32px (guards against platform returning -1 during initial layout)
- **Container resize**: `trackContainerResize(true)` in `init()` causes `updateView()` to fire whenever the host container changes size
- **External domains**: `cognitiveservices.azure.com` and `speech.microsoft.com` declared in manifest for admin review

---

## License

MIT
