import * as React from "react";

export interface ITimerDisplayProps {
    isRecording: boolean;
    elapsedSeconds: number;
    x: number;
    y: number;
    fontSize: number;
}

const formatTime = (totalSeconds: number): string => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

export const TimerDisplay: React.FC<ITimerDisplayProps> = ({ isRecording, elapsedSeconds, x, y, fontSize }) => {
    const timeText = isRecording ? formatTime(elapsedSeconds) : "--:--";

    return (
        <text
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={fontSize}
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="500"
            fill="black"
        >
            {timeText}
        </text>
    );
};
