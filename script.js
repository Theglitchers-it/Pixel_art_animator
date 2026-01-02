// Pixel Art Animator - Main Application
class PixelArtAnimator {
    constructor() {
        // Canvas setup
        this.canvas = document.getElementById('pixel-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.previewCanvas = document.getElementById('preview-canvas');
        this.previewCtx = this.previewCanvas.getContext('2d');

        // Settings
        this.gridSize = 32;
        this.pixelSize = 8;
        this.currentColor = '#000000';
        this.currentTool = 'pen';

        // Animation
        this.frames = [];
        this.currentFrameIndex = 0;
        this.isPlaying = false;
        this.fps = 12;
        this.animationInterval = null;

        // Clipboard
        this.clipboard = null;

        // Initialize
        this.init();
    }

    init() {
        this.setupCanvas();
        this.createFirstFrame();
        this.setupEventListeners();
        this.updateFramesUI();
        this.updatePreview();
    }

    setupCanvas() {
        this.canvas.width = this.gridSize * this.pixelSize;
        this.canvas.height = this.gridSize * this.pixelSize;
        this.previewCanvas.width = this.gridSize * 4;
        this.previewCanvas.height = this.gridSize * 4;

        // Disable image smoothing for pixel-perfect rendering
        this.ctx.imageSmoothingEnabled = false;
        this.previewCtx.imageSmoothingEnabled = false;

        this.drawGrid();
    }

    createFirstFrame() {
        const frameData = this.ctx.createImageData(this.gridSize, this.gridSize);
        // Initialize with transparent pixels
        for (let i = 0; i < frameData.data.length; i += 4) {
            frameData.data[i] = 255;     // R
            frameData.data[i + 1] = 255; // G
            frameData.data[i + 2] = 255; // B
            frameData.data[i + 3] = 0;   // A (transparent)
        }
        this.frames.push(frameData);
        this.renderCurrentFrame();
    }

    drawGrid() {
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 1;

        for (let x = 0; x <= this.gridSize; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * this.pixelSize, 0);
            this.ctx.lineTo(x * this.pixelSize, this.canvas.height);
            this.ctx.stroke();
        }

        for (let y = 0; y <= this.gridSize; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * this.pixelSize);
            this.ctx.lineTo(this.canvas.width, y * this.pixelSize);
            this.ctx.stroke();
        }
    }

    renderCurrentFrame() {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = this.gridSize;
        tempCanvas.height = this.gridSize;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.putImageData(this.frames[this.currentFrameIndex], 0, 0);

        this.ctx.fillStyle = '#fff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.imageSmoothingEnabled = false;
        this.ctx.drawImage(tempCanvas, 0, 0, this.canvas.width, this.canvas.height);
        this.drawGrid();
    }

    getPixelPosition(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = Math.floor((e.clientX - rect.left) / this.pixelSize);
        const y = Math.floor((e.clientY - rect.top) / this.pixelSize);
        return { x, y };
    }

    setPixel(x, y, color) {
        if (x < 0 || x >= this.gridSize || y < 0 || y >= this.gridSize) return;

        const frame = this.frames[this.currentFrameIndex];
        const index = (y * this.gridSize + x) * 4;

        if (color === 'transparent') {
            frame.data[index + 3] = 0;
        } else {
            const rgb = this.hexToRgb(color);
            frame.data[index] = rgb.r;
            frame.data[index + 1] = rgb.g;
            frame.data[index + 2] = rgb.b;
            frame.data[index + 3] = 255;
        }

        this.renderCurrentFrame();
        this.updatePreview();
    }

    getPixelColor(x, y) {
        if (x < 0 || x >= this.gridSize || y < 0 || y >= this.gridSize) return null;

        const frame = this.frames[this.currentFrameIndex];
        const index = (y * this.gridSize + x) * 4;

        if (frame.data[index + 3] === 0) return 'transparent';

        return this.rgbToHex(
            frame.data[index],
            frame.data[index + 1],
            frame.data[index + 2]
        );
    }

    fill(startX, startY, targetColor, fillColor) {
        if (targetColor === fillColor) return;

        const stack = [[startX, startY]];
        const visited = new Set();

        while (stack.length > 0) {
            const [x, y] = stack.pop();
            const key = `${x},${y}`;

            if (x < 0 || x >= this.gridSize || y < 0 || y >= this.gridSize) continue;
            if (visited.has(key)) continue;

            const currentColor = this.getPixelColor(x, y);
            if (currentColor !== targetColor) continue;

            visited.add(key);
            this.setPixel(x, y, fillColor);

            stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
        }
    }

    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : { r: 0, g: 0, b: 0 };
    }

    rgbToHex(r, g, b) {
        return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    }

    setupEventListeners() {
        let isDrawing = false;

        // Canvas drawing
        this.canvas.addEventListener('mousedown', (e) => {
            isDrawing = true;
            this.handleCanvasClick(e);
        });

        this.canvas.addEventListener('mousemove', (e) => {
            if (isDrawing && (this.currentTool === 'pen' || this.currentTool === 'eraser')) {
                this.handleCanvasClick(e);
            }
        });

        this.canvas.addEventListener('mouseup', () => isDrawing = false);
        this.canvas.addEventListener('mouseleave', () => isDrawing = false);

        // Tools
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentTool = btn.dataset.tool;
            });
        });

        // Color palette
        document.querySelectorAll('.color-swatch').forEach(swatch => {
            swatch.addEventListener('click', () => {
                document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
                swatch.classList.add('active');
                this.currentColor = swatch.dataset.color;
            });
        });

        document.getElementById('custom-color').addEventListener('input', (e) => {
            this.currentColor = e.target.value;
            document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
        });

        // Grid size
        document.getElementById('grid-size').addEventListener('change', (e) => {
            this.gridSize = parseInt(e.target.value);
            document.getElementById('grid-size-value').textContent = this.gridSize;
            document.getElementById('grid-size-value-y').textContent = this.gridSize;
            this.setupCanvas();
            this.frames = [];
            this.createFirstFrame();
            this.updateFramesUI();
        });

        // Zoom
        document.getElementById('zoom-in').addEventListener('click', () => {
            this.pixelSize = Math.min(this.pixelSize + 2, 20);
            document.getElementById('zoom-value').textContent = this.pixelSize + 'x';
            this.setupCanvas();
            this.renderCurrentFrame();
        });

        document.getElementById('zoom-out').addEventListener('click', () => {
            this.pixelSize = Math.max(this.pixelSize - 2, 4);
            document.getElementById('zoom-value').textContent = this.pixelSize + 'x';
            this.setupCanvas();
            this.renderCurrentFrame();
        });

        // Actions
        document.getElementById('clear-frame').addEventListener('click', () => {
            if (confirm('Clear current frame?')) {
                this.createFirstFrame();
                this.frames[this.currentFrameIndex] = this.frames[this.frames.length - 1];
                this.frames.pop();
                this.renderCurrentFrame();
                this.updateFramesUI();
            }
        });

        document.getElementById('copy-frame').addEventListener('click', () => {
            const frame = this.frames[this.currentFrameIndex];
            this.clipboard = new ImageData(
                new Uint8ClampedArray(frame.data),
                frame.width,
                frame.height
            );
        });

        document.getElementById('paste-frame').addEventListener('click', () => {
            if (this.clipboard) {
                this.frames[this.currentFrameIndex] = new ImageData(
                    new Uint8ClampedArray(this.clipboard.data),
                    this.clipboard.width,
                    this.clipboard.height
                );
                this.renderCurrentFrame();
                this.updateFramesUI();
            }
        });

        // Animation
        document.getElementById('add-frame').addEventListener('click', () => {
            const newFrame = this.ctx.createImageData(this.gridSize, this.gridSize);
            // Copy current frame
            const currentFrame = this.frames[this.currentFrameIndex];
            newFrame.data.set(currentFrame.data);
            this.frames.push(newFrame);
            this.currentFrameIndex = this.frames.length - 1;
            this.renderCurrentFrame();
            this.updateFramesUI();
        });

        document.getElementById('play-pause').addEventListener('click', () => {
            this.toggleAnimation();
        });

        document.getElementById('fps-slider').addEventListener('input', (e) => {
            this.fps = parseInt(e.target.value);
            document.getElementById('fps-value').textContent = this.fps;
            if (this.isPlaying) {
                this.stopAnimation();
                this.playAnimation();
            }
        });

        // Export
        document.getElementById('export-png').addEventListener('click', () => {
            this.exportPNG();
        });

        document.getElementById('export-gif').addEventListener('click', () => {
            this.exportGIF();
        });

        document.getElementById('export-spritesheet').addEventListener('click', () => {
            this.exportSpriteSheet();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'p') this.currentTool = 'pen';
            if (e.key === 'e') this.currentTool = 'eraser';
            if (e.key === 'f') this.currentTool = 'fill';
            if (e.key === 'i') this.currentTool = 'eyedropper';
            if (e.key === ' ') {
                e.preventDefault();
                this.toggleAnimation();
            }
        });
    }

    handleCanvasClick(e) {
        const { x, y } = this.getPixelPosition(e);

        switch (this.currentTool) {
            case 'pen':
                this.setPixel(x, y, this.currentColor);
                break;
            case 'eraser':
                this.setPixel(x, y, 'transparent');
                break;
            case 'fill':
                const targetColor = this.getPixelColor(x, y);
                this.fill(x, y, targetColor, this.currentColor);
                break;
            case 'eyedropper':
                const color = this.getPixelColor(x, y);
                if (color && color !== 'transparent') {
                    this.currentColor = color;
                    document.getElementById('custom-color').value = color;
                }
                break;
        }
    }

    updateFramesUI() {
        const container = document.getElementById('frames-container');
        container.innerHTML = '';

        this.frames.forEach((frame, index) => {
            const frameItem = document.createElement('div');
            frameItem.className = 'frame-item' + (index === this.currentFrameIndex ? ' active' : '');

            const thumbnail = document.createElement('canvas');
            thumbnail.className = 'frame-thumbnail';
            thumbnail.width = 60;
            thumbnail.height = 60;
            const thumbCtx = thumbnail.getContext('2d');
            thumbCtx.imageSmoothingEnabled = false;

            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = this.gridSize;
            tempCanvas.height = this.gridSize;
            const tempCtx = tempCanvas.getContext('2d');
            tempCtx.putImageData(frame, 0, 0);

            thumbCtx.fillStyle = '#fff';
            thumbCtx.fillRect(0, 0, 60, 60);
            thumbCtx.drawImage(tempCanvas, 0, 0, 60, 60);

            const info = document.createElement('div');
            info.className = 'frame-info';
            info.innerHTML = `<div class="frame-number">Frame ${index + 1}</div>`;

            const actions = document.createElement('div');
            actions.className = 'frame-actions';
            actions.innerHTML = `
                <button class="delete-frame" data-index="${index}">🗑️</button>
            `;

            frameItem.appendChild(thumbnail);
            frameItem.appendChild(info);
            frameItem.appendChild(actions);

            frameItem.addEventListener('click', (e) => {
                if (!e.target.classList.contains('delete-frame')) {
                    this.currentFrameIndex = index;
                    this.renderCurrentFrame();
                    this.updateFramesUI();
                }
            });

            const deleteBtn = actions.querySelector('.delete-frame');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (this.frames.length > 1) {
                    this.frames.splice(index, 1);
                    if (this.currentFrameIndex >= this.frames.length) {
                        this.currentFrameIndex = this.frames.length - 1;
                    }
                    this.renderCurrentFrame();
                    this.updateFramesUI();
                }
            });

            container.appendChild(frameItem);
        });

        document.getElementById('frame-count').textContent = this.frames.length;
    }

    updatePreview() {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = this.gridSize;
        tempCanvas.height = this.gridSize;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.putImageData(this.frames[this.currentFrameIndex], 0, 0);

        this.previewCtx.fillStyle = '#fff';
        this.previewCtx.fillRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);

        this.previewCtx.imageSmoothingEnabled = false;
        this.previewCtx.drawImage(
            tempCanvas,
            0, 0,
            this.previewCanvas.width,
            this.previewCanvas.height
        );
    }

    toggleAnimation() {
        if (this.isPlaying) {
            this.stopAnimation();
        } else {
            this.playAnimation();
        }
    }

    playAnimation() {
        this.isPlaying = true;
        document.getElementById('play-pause').textContent = '⏸️ Pause';

        let frameIndex = 0;
        this.animationInterval = setInterval(() => {
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = this.gridSize;
            tempCanvas.height = this.gridSize;
            const tempCtx = tempCanvas.getContext('2d');
            tempCtx.putImageData(this.frames[frameIndex], 0, 0);

            this.previewCtx.fillStyle = '#fff';
            this.previewCtx.fillRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);

            this.previewCtx.imageSmoothingEnabled = false;
            this.previewCtx.drawImage(
                tempCanvas,
                0, 0,
                this.previewCanvas.width,
                this.previewCanvas.height
            );

            frameIndex = (frameIndex + 1) % this.frames.length;
        }, 1000 / this.fps);
    }

    stopAnimation() {
        this.isPlaying = false;
        document.getElementById('play-pause').textContent = '▶️ Play';
        clearInterval(this.animationInterval);
        this.updatePreview();
    }

    exportPNG() {
        const link = document.createElement('a');
        link.download = `pixel-art-${Date.now()}.png`;

        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = this.gridSize;
        exportCanvas.height = this.gridSize;
        const exportCtx = exportCanvas.getContext('2d');
        exportCtx.putImageData(this.frames[this.currentFrameIndex], 0, 0);

        link.href = exportCanvas.toDataURL('image/png');
        link.click();
    }

    exportGIF() {
        const gif = new GIF({
            workers: 2,
            quality: 10,
            width: this.gridSize,
            height: this.gridSize,
            workerScript: 'https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.worker.js'
        });

        this.frames.forEach((frame) => {
            const canvas = document.createElement('canvas');
            canvas.width = this.gridSize;
            canvas.height = this.gridSize;
            const ctx = canvas.getContext('2d');
            ctx.putImageData(frame, 0, 0);
            gif.addFrame(canvas, { delay: 1000 / this.fps });
        });

        gif.on('finished', (blob) => {
            const link = document.createElement('a');
            link.download = `pixel-animation-${Date.now()}.gif`;
            link.href = URL.createObjectURL(blob);
            link.click();
        });

        gif.render();
    }

    exportSpriteSheet() {
        const cols = Math.ceil(Math.sqrt(this.frames.length));
        const rows = Math.ceil(this.frames.length / cols);

        const spriteSheet = document.createElement('canvas');
        spriteSheet.width = cols * this.gridSize;
        spriteSheet.height = rows * this.gridSize;
        const ctx = spriteSheet.getContext('2d');

        this.frames.forEach((frame, index) => {
            const x = (index % cols) * this.gridSize;
            const y = Math.floor(index / cols) * this.gridSize;

            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = this.gridSize;
            tempCanvas.height = this.gridSize;
            const tempCtx = tempCanvas.getContext('2d');
            tempCtx.putImageData(frame, 0, 0);

            ctx.drawImage(tempCanvas, x, y);
        });

        const link = document.createElement('a');
        link.download = `sprite-sheet-${Date.now()}.png`;
        link.href = spriteSheet.toDataURL('image/png');
        link.click();
    }
}

// Initialize the application
const app = new PixelArtAnimator();
