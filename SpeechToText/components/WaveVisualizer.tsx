import * as React from "react";

export interface IWaveVisualizerProps {
    isRecording: boolean;
    isRecognizing: boolean;
    color: string;
    x: number;      // left edge
    y: number;      // vertical center
    width: number;  // available width for the wave area
    height: number; // max bar height
}

// Each bar gets a unique EQ class for an organic equalizer feel
const EQ_CLASSES = [
    "stt-eq-1", "stt-eq-2", "stt-eq-3", "stt-eq-4", "stt-eq-5",
    "stt-eq-6", "stt-eq-7", "stt-eq-8", "stt-eq-9",
];

export const WaveVisualizer: React.FC<IWaveVisualizerProps> = ({ isRecording, isRecognizing, color, x, y, width, height }) => {
    if (width <= 0 || height <= 0) return null;

    const barCount = 9;
    const barWidth = Math.max(2, width / (barCount * 2 - 1));
    const gap = barWidth;
    const totalBarsWidth = barCount * barWidth + (barCount - 1) * gap;
    const startX = x + (width - totalBarsWidth) / 2;
    const maxBarHeight = height;

    if (!isRecording) {
        // Idle — single flat bar
        const flatHeight = Math.max(2, maxBarHeight * 0.2);
        return (
            <rect
                x={x}
                y={y - flatHeight / 2}
                width={width}
                height={flatHeight}
                rx={flatHeight / 2}
                fill={color}
            />
        );
    }

    // Recording — show individual bars (resting or animated)
    return (
        <g>
            {Array.from({ length: barCount }, (_, i) => {
                const barClass = isRecognizing
                    ? `stt-wave-bar ${EQ_CLASSES[i % EQ_CLASSES.length]}`
                    : "stt-wave-bar stt-resting";

                return (
                    <rect
                        key={i}
                        className={barClass}
                        x={startX + i * (barWidth + gap)}
                        y={y - maxBarHeight / 2}
                        width={barWidth}
                        height={maxBarHeight}
                        rx={barWidth / 2}
                        fill={color}
                    />
                );
            })}
        </g>
    );
};
