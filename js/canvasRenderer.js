class CanvasRenderer {
    constructor(graphState, selectionManager) {
        this.graphState = graphState;
        this.selectionManager = selectionManager;
        this.canvas = document.getElementById('graph-canvas');
        
        this.scale = 1;
        this.translateX = 0;
        this.translateY = 0;
        
        this.isPanning = false;
        this.lastPanX = 0;
        this.lastPanY = 0;
        
        this.selectionBox = null;
        this.isSelecting = false;
        this.selectionStartX = 0;
        this.selectionStartY = 0;
    }
    
    initialize() {
        this.setupEventListeners();
        this.applyTransform();
    }
    
    setupEventListeners() {
        // Panning
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        document.addEventListener('mousemove', this.handleMouseMove.bind(this));
        document.addEventListener('mouseup', this.handleMouseUp.bind(this));
        
        // Zooming
        this.canvas.addEventListener('wheel', this.handleWheel.bind(this), { passive: false });
        
        // Context menu to prevent default
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
    }
    
    handleMouseDown(e) {
        if (e.button === 0) { // Left click
            // Check if clicking on empty space
            if (e.target === this.canvas || e.target.classList.contains('graph-canvas')) {
                this.startSelection(e);
            } else {
                this.startPanning(e);
            }
        } else if (e.button === 2) { // Right click
            // Panning with right click
            this.startPanning(e);
        }
    }
    
    startPanning(e) {
        this.isPanning = true;
        this.lastPanX = e.clientX;
        this.lastPanY = e.clientY;
        this.canvas.style.cursor = 'grabbing';
        
        e.preventDefault();
        e.stopPropagation();
    }
    
    startSelection(e) {
        this.isSelecting = true;
        this.selectionStartX = e.clientX;
        this.selectionStartY = e.clientY;
        
        // Create selection box
        this.selectionBox = document.createElement('div');
        this.selectionBox.className = 'selection-box';
        this.canvas.appendChild(this.selectionBox);
        
        if (!e.ctrlKey && !e.shiftKey) {
            this.selectionManager.clearSelection();
        }
    }
    
    handleMouseMove(e) {
        if (this.isPanning) {
            this.pan(e.clientX, e.clientY);
        } else if (this.isSelecting) {
            this.updateSelectionBox(e.clientX, e.clientY);
        }
    }
    
    handleMouseUp(e) {
        if (this.isPanning) {
            this.isPanning = false;
            this.canvas.style.cursor = 'default';
        } else if (this.isSelecting) {
            this.finishSelection();
        }
    }
    
    pan(currentX, currentY) {
        const deltaX = currentX - this.lastPanX;
        const deltaY = currentY - this.lastPanY;
        
        this.translateX += deltaX;
        this.translateY += deltaY;
        
        this.lastPanX = currentX;
        this.lastPanY = currentY;
        
        this.applyTransform();
    }
    
    updateSelectionBox(currentX, currentY) {
        if (!this.selectionBox) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const startX = Math.min(this.selectionStartX, currentX) - rect.left;
        const startY = Math.min(this.selectionStartY, currentY) - rect.top;
        const width = Math.abs(currentX - this.selectionStartX);
        const height = Math.abs(currentY - this.selectionStartY);
        
        this.selectionBox.style.left = `${startX}px`;
        this.selectionBox.style.top = `${startY}px`;
        this.selectionBox.style.width = `${width}px`;
        this.selectionBox.style.height = `${height}px`;
    }
    
    finishSelection() {
        if (!this.selectionBox) return;
        
        const rect = this.selectionBox.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();
        
        // Convert selection box to canvas coordinates
        const selectionRect = {
            left: (rect.left - canvasRect.left - this.translateX) / this.scale,
            top: (rect.top - canvasRect.top - this.translateY) / this.scale,
            right: (rect.right - canvasRect.left - this.translateX) / this.scale,
            bottom: (rect.bottom - canvasRect.top - this.translateY) / this.scale
        };
        
        // Select nodes within the selection box
        for (const node of this.graphState.getAllNodes()) {
            const nodeRect = {
                left: node.x,
                top: node.y,
                right: node.x + node.width,
                bottom: node.y + node.height
            };
            
            if (this.rectanglesOverlap(selectionRect, nodeRect)) {
                this.selectionManager.selectNode(node.id);
            }
        }
        
        // Clean up
        this.selectionBox.remove();
        this.selectionBox = null;
        this.isSelecting = false;
    }
    
    rectanglesOverlap(rect1, rect2) {
        return !(rect1.right < rect2.left || 
                rect1.left > rect2.right || 
                rect1.bottom < rect2.top || 
                rect1.top > rect2.bottom);
    }
    
    handleWheel(e) {
        e.preventDefault();
        
        const zoomIntensity = 0.1;
        const wheel = e.deltaY < 0 ? 1 : -1;
        const zoom = Math.exp(wheel * zoomIntensity);
        
        // Get mouse position relative to canvas
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        // Calculate the world coordinates before zoom
        const worldX = (mouseX - this.translateX) / this.scale;
        const worldY = (mouseY - this.translateY) / this.scale;
        
        // Apply zoom
        this.scale *= zoom;
        this.scale = Math.max(0.1, Math.min(5, this.scale)); // Clamp scale
        
        // Adjust translation so the point under mouse stays fixed
        this.translateX = mouseX - worldX * this.scale;
        this.translateY = mouseY - worldY * this.scale;
        
        this.applyTransform();
    }
    
    applyTransform() {
        this.canvas.style.transform = `translate(${this.translateX}px, ${this.translateY}px) scale(${this.scale})`;
    }
    
    resetView() {
        this.scale = 1;
        this.translateX = 0;
        this.translateY = 0;
        this.applyTransform();
    }
}
