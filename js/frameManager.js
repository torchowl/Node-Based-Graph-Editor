class FrameManager {
    constructor(graphState, selectionManager) {
        this.graphState = graphState;
        this.selectionManager = selectionManager;
        this.canvas = document.getElementById('graph-canvas');
    }
    
    renderAll() {
        // Clear existing frames
        const existingFrames = this.canvas.querySelectorAll('.frame');
        existingFrames.forEach(frame => frame.remove());
        
        // Render all frames
        for (const frame of this.graphState.getAllFrames()) {
            this.renderFrame(frame);
        }
    }
    
    renderFrame(frame) {
        const frameElement = document.createElement('div');
        frameElement.className = 'frame';
        frameElement.id = `frame-${frame.id}`;
        frameElement.style.left = `${frame.x}px`;
        frameElement.style.top = `${frame.y}px`;
        frameElement.style.width = `${frame.width}px`;
        frameElement.style.height = `${frame.height}px`;
        frameElement.style.backgroundColor = frame.color;
        frameElement.style.borderColor = frame.color ? 
            this.adjustColor(frame.color, -30) : '#555';
        
        // Frame header
        const header = document.createElement('div');
        header.className = 'frame-header';
        
        const title = document.createElement('div');
        title.className = 'frame-title';
        title.textContent = frame.title;
        title.setAttribute('contenteditable', 'true');
        
        header.appendChild(title);
        frameElement.appendChild(header);
        
        // Add event listeners
        this.addFrameEventListeners(frameElement, frame);
        
        // Add to canvas (frames should be behind nodes)
        this.canvas.appendChild(frameElement);
        
        return frameElement;
    }
    
    addFrameEventListeners(frameElement, frame) {
        let isDragging = false;
        let dragOffsetX, dragOffsetY;
        let startX, startY;
        
        // Mouse down for dragging
        frameElement.addEventListener('mousedown', (e) => {
            if (e.target.getAttribute('contenteditable') === 'true') return;
            
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            dragOffsetX = startX - frame.x;
            dragOffsetY = startY - frame.y;
            
            if (!e.ctrlKey && !e.shiftKey) {
                this.selectionManager.clearSelection();
            }
            
            this.selectionManager.selectFrame(frame.id);
            e.stopPropagation();
        });
        
        // Mouse move for dragging
        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            const newX = e.clientX - dragOffsetX;
            const newY = e.clientY - dragOffsetY;
            
            this.graphState.updateFrame(frame.id, { x: newX, y: newY });
            frameElement.style.left = `${newX}px`;
            frameElement.style.top = `${newY}px`;
        });
        
        // Mouse up to stop dragging
        document.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        // Resize handling (simplified - would need more sophisticated implementation)
        frameElement.addEventListener('dblclick', (e) => {
            if (e.target === frameElement) {
                const newWidth = prompt('Enter frame width:', frame.width);
                const newHeight = prompt('Enter frame height:', frame.height);
                
                if (newWidth && newHeight) {
                    this.graphState.updateFrame(frame.id, { 
                        width: parseInt(newWidth), 
                        height: parseInt(newHeight) 
                    });
                    this.renderFrame(frame);
                }
            }
        });
        
        // Title editing
        const title = frameElement.querySelector('.frame-title');
        title.addEventListener('blur', () => {
            this.graphState.updateFrame(frame.id, { title: title.textContent });
        });
        
        title.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                title.blur();
            }
        });
    }
    
    adjustColor(color, amount) {
        // Simple color adjustment for border
        // In a full implementation, this would properly parse and adjust the color
        return color;
    }
    
    createFrame(x, y, width, height, title = 'Frame') {
        const frame = this.graphState.addFrame({
            x, y, width, height, title
        });
        
        this.renderFrame(frame);
        return frame;
    }
}
