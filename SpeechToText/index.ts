import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { SpeechToTextComponent, ISpeechToTextComponentProps } from "./SpeechToTextComponent";
import * as React from "react";

export class SpeechToText implements ComponentFramework.ReactControl<IInputs, IOutputs> {
    private context!: ComponentFramework.Context<IInputs>;
    private notifyOutputChanged!: () => void;
    private speakingText = "";
    private spokenText = "";
    private currentState = "Idle";

    public init(
        context: ComponentFramework.Context<IInputs>,
        notifyOutputChanged: () => void,
        _state: ComponentFramework.Dictionary
    ): void {
        this.context = context;
        this.notifyOutputChanged = notifyOutputChanged;

        // Enable container size tracking so updateView fires on resize
        context.mode.trackContainerResize(true);
    }

    public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
        this.context = context;

        const props: ISpeechToTextComponentProps = {
            azureSpeechKey: context.parameters.AzureSpeechKey?.raw ?? "",
            azureSpeechRegion: context.parameters.AzureSpeechRegion?.raw ?? "",
            language: context.parameters.Language?.raw ?? "en-US",
            width: context.mode.allocatedWidth ?? 256,
            height: context.mode.allocatedHeight ?? 64,
            buttonColor: context.parameters.ButtonColor?.raw ?? "",
            waveColor: context.parameters.WaveColor?.raw ?? "",
            backgroundColor: context.parameters.BackgroundColor?.raw ?? "",
            borderColor: context.parameters.BorderColor?.raw ?? "",
            resetOnStart: context.parameters.ResetOnStart?.raw ?? true,
            resetSignal: context.parameters.ResetSignal?.raw ?? false,

            onSpeakingTextChanged: (text: string) => {
                this.speakingText = text;
                this.notifyOutputChanged();
            },
            onSpokenTextChanged: (text: string) => {
                this.spokenText = text;
                this.notifyOutputChanged();
            },
            onStateChanged: (state: string) => {
                this.currentState = state;
                this.notifyOutputChanged();
            },
            onRecordingStarted: () => {
                (this.context.events as Record<string, (() => void) | undefined>)?.OnRecordingStarted?.();
            },
            onRecordingStopped: () => {
                (this.context.events as Record<string, (() => void) | undefined>)?.OnRecordingStopped?.();
            },
            onRecognizing: () => {
                (this.context.events as Record<string, (() => void) | undefined>)?.OnRecognizing?.();
            },
            onSpeechRecognized: () => {
                (this.context.events as Record<string, (() => void) | undefined>)?.OnSpeechRecognized?.();
            },
            onSpeechStartDetected: () => {
                (this.context.events as Record<string, (() => void) | undefined>)?.OnSpeechStartDetected?.();
            },
            onSpeechEndDetected: () => {
                (this.context.events as Record<string, (() => void) | undefined>)?.OnSpeechEndDetected?.();
            },
            onSessionStarted: () => {
                (this.context.events as Record<string, (() => void) | undefined>)?.OnSessionStarted?.();
            },
            onSessionStopped: () => {
                (this.context.events as Record<string, (() => void) | undefined>)?.OnSessionStopped?.();
            },
            onCanceled: () => {
                (this.context.events as Record<string, (() => void) | undefined>)?.OnCanceled?.();
            },
            onError: () => {
                (this.context.events as Record<string, (() => void) | undefined>)?.OnError?.();
            },
        };

        return React.createElement(SpeechToTextComponent, props);
    }

    public getOutputs(): IOutputs {
        return {
            SpeakingText: this.speakingText,
            SpokenText: this.spokenText,
            CurrentState: this.currentState,
        };
    }

    public destroy(): void {
        // React component cleanup is handled by useEffect unmount
    }
}
