import * as React from "react";

export interface IActionButtonProps {
    isRecording: boolean;
    color: string;
    size: number; // diameter of the circle
    onClick: () => void;
}

export const ActionButton: React.FC<IActionButtonProps> = ({ isRecording, color, size, onClick }) => {
    const radius = size / 2;
    // Icon sizing proportional to button
    const iconScale = size / 48; // 48 is original design circle diameter (r=24)

    return (
        <g
            onClick={onClick}
            style={{ cursor: "pointer" }}
            role="button"
            aria-label={isRecording ? "Stop recording" : "Start recording"}
        >
            <circle cx={radius} cy={radius} r={radius} fill={color} />
            {/* Hover hit-area extends slightly beyond circle for easier clicking */}
            <circle cx={radius} cy={radius} r={radius * 1.05} fill="transparent" />

            {isRecording ? (
                /* Stop icon — white rounded square */
                <rect
                    x={radius - 10 * iconScale}
                    y={radius - 10 * iconScale}
                    width={20 * iconScale}
                    height={20 * iconScale}
                    rx={4 * iconScale}
                    fill="white"
                />
            ) : (
                /* Microphone icon */
                <>
                    <rect
                        x={radius - 3.5 * iconScale}
                        y={radius - 14 * iconScale}
                        width={7 * iconScale}
                        height={18 * iconScale}
                        rx={3.5 * iconScale}
                        stroke="white"
                        strokeWidth={2 * iconScale}
                        fill="none"
                    />
                    <path
                        d={`M${radius + 8 * iconScale} ${radius + 1 * iconScale}
                           C${radius + 8 * iconScale} ${radius + 5.4 * iconScale}
                            ${radius + 4.2 * iconScale} ${radius + 9 * iconScale}
                            ${radius} ${radius + 9 * iconScale}
                           C${radius - 4.2 * iconScale} ${radius + 9 * iconScale}
                            ${radius - 8 * iconScale} ${radius + 5.4 * iconScale}
                            ${radius - 8 * iconScale} ${radius + 1 * iconScale}`}
                        stroke="white"
                        strokeWidth={2 * iconScale}
                        strokeLinecap="round"
                        fill="none"
                    />
                    <line
                        x1={radius}
                        y1={radius + 10 * iconScale}
                        x2={radius}
                        y2={radius + 14 * iconScale}
                        stroke="white"
                        strokeWidth={2 * iconScale}
                        strokeLinecap="round"
                    />
                </>
            )}
        </g>
    );
};
