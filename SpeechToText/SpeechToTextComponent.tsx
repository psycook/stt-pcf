import * as React from "react";
import * as SpeechSDK from "microsoft-cognitiveservices-speech-sdk";
import { ActionButton } from "./components/ActionButton";
import { TimerDisplay } from "./components/TimerDisplay";
import { WaveVisualizer } from "./components/WaveVisualizer";

export interface ISpeechToTextComponentProps {
    azureSpeechKey: string;
    azureSpeechRegion: string;
    language: string;
    width: number;
    height: number;
    buttonColor: string;
    waveColor: string;
    backgroundColor: string;
    borderColor: string;
    resetOnStart: boolean;
    resetSignal: boolean;
    onSpeakingTextChanged: (text: string) => void;
    onSpokenTextChanged: (text: string) => void;
    onStateChanged: (state: string) => void;
    onRecordingStarted?: () => void;
    onRecordingStopped?: () => void;
    onRecognizing?: () => void;
    onSpeechRecognized?: () => void;
    onSpeechStartDetected?: () => void;
    onSpeechEndDetected?: () => void;
    onSessionStarted?: () => void;
    onSessionStopped?: () => void;
    onCanceled?: () => void;
    onError?: () => void;
}

const DEFAULT_COLOR = "#3366CC"; // web-safe blue
const DEFAULT_BG = "#D9D9D9";
const DEFAULT_BORDER = "#7C7C7C";

const isValidColor = (value: string): boolean =>
    /^#([0-9A-Fa-f]{3}){1,2}$/.test(value);

export const SpeechToTextComponent: React.FC<ISpeechToTextComponentProps> = (props) => {
    const [isRecording, setIsRecording] = React.useState(false);
    const [isRecognizing, setIsRecognizing] = React.useState(false);
    const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
    const [errorMessage, setErrorMessage] = React.useState("");

    const recognizerRef = React.useRef<SpeechSDK.SpeechRecognizer | null>(null);
    const timerRef = React.useRef<number | null>(null);
    const isDestroyedRef = React.useRef(false);
    const accumulatedTextRef = React.useRef("");
    const speakingTextRef = React.useRef("");
    const resetSignalRef = React.useRef(props.resetSignal);

    const propsRef = React.useRef(props);
    propsRef.current = props;

    React.useEffect(() => {
        return () => {
            isDestroyedRef.current = true;
            disposeRecognizer();
            clearTimer();
        };
    }, []);

    // Reset when ResetSignal toggles
    React.useEffect(() => {
        if (props.resetSignal !== resetSignalRef.current) {
            resetSignalRef.current = props.resetSignal;
            // Stop recording if active
            if (recognizerRef.current) {
                disposeRecognizer();
                clearTimer();
                setIsRecording(false);
                setIsRecognizing(false);
                propsRef.current.onRecordingStopped?.();
            }
            // Clear all text and reset state
            accumulatedTextRef.current = "";
            setElapsedSeconds(0);
            setErrorMessage("");
            propsRef.current.onSpeakingTextChanged("");
            propsRef.current.onSpokenTextChanged("");
            propsRef.current.onStateChanged("Idle");
        }
    }, [props.resetSignal]);

    const clearTimer = (): void => {
        if (timerRef.current !== null) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
        }
    };

    const disposeRecognizer = (): void => {
        const recognizer = recognizerRef.current;
        if (!recognizer) return;

        recognizer.recognizing = undefined as unknown as typeof recognizer.recognizing;
        recognizer.recognized = undefined as unknown as typeof recognizer.recognized;
        recognizer.canceled = undefined as unknown as typeof recognizer.canceled;
        recognizer.sessionStopped = undefined as unknown as typeof recognizer.sessionStopped;

        recognizerRef.current = null;

        try {
            recognizer.stopContinuousRecognitionAsync(
                () => { try { recognizer.close(); } catch { /* already closed */ } },
                () => { try { recognizer.close(); } catch { /* already closed */ } }
            );
        } catch {
            try { recognizer.close(); } catch { /* already closed */ }
        }
    };

    const stopRecording = (): void => {
        if (!recognizerRef.current) return;
        propsRef.current.onStateChanged("Stopping");

        // Commit any in-progress interim text to SpokenText
        const interim = speakingTextRef.current;
        if (interim) {
            accumulatedTextRef.current = accumulatedTextRef.current
                ? `${accumulatedTextRef.current} ${interim}`
                : interim;
            propsRef.current.onSpokenTextChanged(accumulatedTextRef.current);
            speakingTextRef.current = "";
        }

        disposeRecognizer();
        clearTimer();
        setIsRecording(false);
        setIsRecognizing(false);
        propsRef.current.onSpeakingTextChanged("");
        propsRef.current.onRecordingStopped?.();
        propsRef.current.onStateChanged("Idle");
    };

    const startRecording = (): void => {
        const { azureSpeechKey, azureSpeechRegion, language } = propsRef.current;

        if (!azureSpeechKey || !azureSpeechRegion) {
            setErrorMessage("Azure Speech key and region are required.");
            propsRef.current.onStateChanged("Error");
            propsRef.current.onError?.();
            return;
        }

        try {
            setErrorMessage("");
            propsRef.current.onStateChanged("Starting");
            if (propsRef.current.resetOnStart) {
                accumulatedTextRef.current = "";
                propsRef.current.onSpokenTextChanged("");
            }

            const speechConfig = SpeechSDK.SpeechConfig.fromSubscription(
                azureSpeechKey,
                azureSpeechRegion
            );
            speechConfig.speechRecognitionLanguage = language || "en-US";

            const audioConfig = SpeechSDK.AudioConfig.fromDefaultMicrophoneInput();
            const recognizer = new SpeechSDK.SpeechRecognizer(speechConfig, audioConfig);

            recognizer.recognizing = (_sender, event) => {
                if (isDestroyedRef.current) return;
                setIsRecognizing(true);
                speakingTextRef.current = event.result.text;
                propsRef.current.onStateChanged("Recognizing");
                propsRef.current.onSpeakingTextChanged(event.result.text);
                propsRef.current.onRecognizing?.();
            };

            recognizer.recognized = (_sender, event) => {
                if (isDestroyedRef.current) return;
                setIsRecognizing(false);
                speakingTextRef.current = "";
                if (event.result.reason === SpeechSDK.ResultReason.RecognizedSpeech && event.result.text) {
                    accumulatedTextRef.current = accumulatedTextRef.current
                        ? `${accumulatedTextRef.current} ${event.result.text}`
                        : event.result.text;
                    propsRef.current.onStateChanged("Recognized");
                    propsRef.current.onSpokenTextChanged(accumulatedTextRef.current);
                    propsRef.current.onSpeechRecognized?.();
                    propsRef.current.onSpeakingTextChanged("");
                    propsRef.current.onStateChanged("Listening");
                }
            };

            recognizer.canceled = (_sender, event) => {
                if (isDestroyedRef.current) return;
                setIsRecognizing(false);
                propsRef.current.onStateChanged("Canceled");
                propsRef.current.onCanceled?.();
                if (event.reason === SpeechSDK.CancellationReason.Error) {
                    setErrorMessage(event.errorDetails || "Recognition error");
                    propsRef.current.onStateChanged("Error");
                    propsRef.current.onError?.();
                }
                stopRecording();
            };

            recognizer.sessionStarted = () => {
                if (isDestroyedRef.current) return;
                propsRef.current.onStateChanged("SessionStarted");
                propsRef.current.onSessionStarted?.();
            };

            recognizer.sessionStopped = () => {
                if (isDestroyedRef.current) return;
                propsRef.current.onStateChanged("SessionStopped");
                propsRef.current.onSessionStopped?.();
                stopRecording();
            };

            recognizer.speechStartDetected = () => {
                if (isDestroyedRef.current) return;
                propsRef.current.onSpeechStartDetected?.();
            };

            recognizer.speechEndDetected = () => {
                if (isDestroyedRef.current) return;
                setIsRecognizing(false);
                propsRef.current.onSpeechEndDetected?.();
            };

            recognizerRef.current = recognizer;

            recognizer.startContinuousRecognitionAsync(
                () => {
                    if (isDestroyedRef.current) {
                        disposeRecognizer();
                        return;
                    }
                    setIsRecording(true);
                    setElapsedSeconds(0);
                    timerRef.current = window.setInterval(() => {
                        setElapsedSeconds((prev) => prev + 1);
                    }, 1000);
                    propsRef.current.onStateChanged("Listening");
                    propsRef.current.onRecordingStarted?.();
                },
                (err) => {
                    if (isDestroyedRef.current) return;
                    setErrorMessage(`Failed to start: ${err}`);
                    propsRef.current.onStateChanged("Error");
                    propsRef.current.onError?.();
                    disposeRecognizer();
                }
            );
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : String(err);
            setErrorMessage(`Failed to start recording: ${message}`);
            propsRef.current.onError?.();
        }
    };

    const handleClick = (): void => {
        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    };

    // Responsive layout — guard against -1 or 0 from the platform
    const w = Math.max(props.width, 120);
    const h = Math.max(props.height, 32);
    const buttonColor = isValidColor(props.buttonColor) ? props.buttonColor : DEFAULT_COLOR;
    const waveColor = isValidColor(props.waveColor) ? props.waveColor : DEFAULT_COLOR;
    const bgColor = isValidColor(props.backgroundColor) ? props.backgroundColor : DEFAULT_BG;
    const borderColor = isValidColor(props.borderColor) ? props.borderColor : DEFAULT_BORDER;

    const padding = h * 0.125;
    const buttonDiameter = h - padding * 2;
    const buttonX = padding;
    const centerY = h / 2;

    // Remaining horizontal space after the button
    const remaining = Math.max(0, w - buttonX - buttonDiameter - padding);

    // Timer centered in the first third of remaining space
    const timerX = buttonX + buttonDiameter + remaining * 0.22;
    const timerFontSize = Math.max(10, h * 0.25);

    // Wave fills the right portion with extra right padding
    const waveLeft = buttonX + buttonDiameter + remaining * 0.42;
    const waveRightPadding = padding * 3;
    const waveWidth = Math.max(0, w - waveLeft - waveRightPadding);
    const waveHeight = h * 0.55;

    return (
        <div
            className="stt-container"
            tabIndex={0}
            aria-label={isRecording ? "Stop recording" : "Start recording"}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleClick();
                }
            }}
            style={{ width: w, height: h, position: "relative" }}
        >
            <svg
                width={w}
                height={h}
                viewBox={`0 0 ${w} ${h}`}
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                style={{ pointerEvents: "none" }}
            >
                {/* Pill-shaped background */}
                <rect
                    x="0.5"
                    y="0.5"
                    width={w - 1}
                    height={h - 1}
                    rx={h / 2}
                    fill={bgColor}
                    stroke={borderColor}
                />

                {/* Action button (mic / stop) — visual only */}
                <g transform={`translate(${buttonX}, ${padding})`}>
                    <ActionButton
                        isRecording={isRecording}
                        color={buttonColor}
                        size={buttonDiameter}
                    />
                </g>

                {/* Timer */}
                <TimerDisplay
                    isRecording={isRecording}
                    elapsedSeconds={elapsedSeconds}
                    x={timerX}
                    y={centerY}
                    fontSize={timerFontSize}
                />

                {/* Wave visualizer */}
                <WaveVisualizer
                    isRecording={isRecording}
                    isRecognizing={isRecognizing}
                    color={waveColor}
                    x={waveLeft}
                    y={centerY}
                    width={waveWidth}
                    height={waveHeight}
                />
            </svg>

            {/* HTML button overlay — handles clicks reliably in Canvas Apps */}
            <button
                type="button"
                aria-label={isRecording ? "Stop recording" : "Start recording"}
                onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    handleClick();
                }}
                style={{
                    position: "absolute",
                    left: buttonX,
                    top: padding,
                    width: buttonDiameter,
                    height: buttonDiameter,
                    borderRadius: "50%",
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    padding: 0,
                    margin: 0,
                    outline: "none",
                    zIndex: 1,
                }}
            />

            {errorMessage && <div className="stt-error">{errorMessage}</div>}
        </div>
    );
};
