
import { useEffect, useRef } from "react";
import { useTheme } from "../../context/ThemeContext";

export function KineticFabricBackground() {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const { isDark } = useTheme();

    useEffect(() => {
        const container = containerRef.current;
        const canvas = canvasRef.current;

        if (!container || !canvas) return;

        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) return;

        let currentIsDark = isDark;

        const drawMesh = () => {
            const width = container.clientWidth;
            const height = container.clientHeight;

            if (!width || !height) return;

            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            canvas.width = width * dpr;
            canvas.height = height * dpr;

            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            // Theme colors
            const bgColor = currentIsDark ? "#09090b" : "#F7F8F2";
            const strokeColor = currentIsDark
                ? "255, 255, 255"
                : "23, 27, 19";

            ctx.fillStyle = bgColor;
            ctx.fillRect(0, 0, width, height);

            // Mesh configuration
            const spacing = 38;

            const cols = Math.ceil((width * 1.2) / spacing) + 1;
            const rows = Math.ceil((height * 1.2) / spacing) + 1;

            const startX = -(cols * spacing) / 2;
            const startY = -(rows * spacing) / 2;

            // Fixed perspective — no mouse movement
            const angleX = 0.15;
            const cosX = Math.cos(angleX);
            const sinX = Math.sin(angleX);

            const fov = 620;
            const cx = width / 2;
            const cy = height / 2;

            const grid: {
                x: number;
                y: number;
                scale: number;
                alpha: number;
            }[][] = [];

            // Generate static mesh points
            for (let j = 0; j < rows; j++) {
                grid[j] = [];

                for (let i = 0; i < cols; i++) {
                    const bx = startX + i * spacing;
                    const by = startY + j * spacing;

                    const ry = by * cosX;
                    const rz = by * sinX + 460;

                    const scale = fov / Math.max(1, rz);

                    grid[j][i] = {
                        x: cx + bx * scale,
                        y: cy + ry * scale,
                        scale,
                        alpha: Math.min(
                            1,
                            Math.max(0.08, (scale - 0.45) * 1.4)
                        ),
                    };
                }
            }

            // Draw static mesh lines
            const drawLine = (
                a: (typeof grid)[number][number],
                b: (typeof grid)[number][number]
            ) => {
                const avgScale = (a.scale + b.scale) / 2;
                const avgAlpha = (a.alpha + b.alpha) / 2;

                ctx.strokeStyle = `rgba(${strokeColor}, ${
                    (currentIsDark ? 0.12 : 0.14) * avgAlpha
                })`;

                ctx.lineWidth = 0.75 * avgScale;

                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
            };

            for (let j = 0; j < rows; j++) {
                for (let i = 0; i < cols; i++) {
                    const current = grid[j][i];

                    // Horizontal lines
                    if (i < cols - 1) {
                        drawLine(current, grid[j][i + 1]);
                    }

                    // Vertical lines
                    if (j < rows - 1) {
                        drawLine(current, grid[j + 1][i]);
                    }

                    // Diagonal lines
                    if (i < cols - 1 && j < rows - 1) {
                        drawLine(current, grid[j + 1][i + 1]);
                    }
                }
            }
        };

        // Draw when screen size changes
        const resizeObserver = new ResizeObserver(drawMesh);
        resizeObserver.observe(container);

        // Preserve instant theme switching
        const handleThemeChange = (e: Event) => {
            const customEvent = e as CustomEvent<{
                theme: "dark" | "light";
            }>;

            currentIsDark = customEvent.detail?.theme === "dark";
            drawMesh();
        };

        window.addEventListener(
            "campusmart-theme-change",
            handleThemeChange
        );

        drawMesh();

        return () => {
            resizeObserver.disconnect();

            window.removeEventListener(
                "campusmart-theme-change",
                handleThemeChange
            );
        };
    }, [isDark]);

    return (
        <div
            ref={containerRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#09090b] dark:bg-[#09090b] light:bg-[#F7F8F2] transition-colors duration-300"
            style={{
                backgroundColor: isDark ? "#09090b" : "#F7F8F2",
            }}
        >
            <canvas
                ref={canvasRef}
                className="absolute inset-0 block h-full w-full"
            />
        </div>
    );
}

export default KineticFabricBackground;
