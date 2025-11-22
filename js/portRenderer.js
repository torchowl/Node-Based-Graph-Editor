class PortRenderer {
    constructor(graphState, edgeRenderer) {
        this.graphState = graphState;
        this.edgeRenderer = edgeRenderer;
        this.canvas = document.getElementById('graph-canvas');
        
        // Connection state
        this.connectionInProgress = false;
        this.sourceNodeId = null;
        this.sourcePortId = null;
        this.tempConnection = null;
    }
    
    initialize() {
        this.canvas.addEventListener('mousedown', this.handlePortMouseDown.bind(this));
        document.addEventListener('mousemove', this.handleMouseMove.bind(this));
        document.addEventListener('mouseup', this.handleMouseUp.bind(this));
    }
    
    handlePortMouseDown(e) {
        if (!e.target.classList.contains('port-dot')) return;
        
        const portElement = e.target.closest('.port');
        if (!portElement) return;
        
        const nodeId = portElement.dataset.nodeId;
        const portId = portElement.dataset.portId;
        const portType = portElement.dataset.portType;
        
        if (portType === 'output') {
            this.startConnection(nodeId, portId, e);
        } else {
            // For input ports, we might want to disconnect existing connections
            // Implementation depends on requirements
        }
        
        e.stopPropagation();
    }
    
    startConnection(sourceNodeId, sourcePortId, e) {
        this.connectionInProgress = true;
        this.sourceNodeId = sourceNodeId;
        this.sourcePortId = sourcePortId;
        
        // Create temporary connection line
        this.tempConnection = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        this.tempConnection.classList.add('connection-path');
        this.tempConnection.style.stroke = '#007acc';
        this.tempConnection.style.strokeDasharray = '5,5';
        
        const svg = this.canvas.querySelector('svg');
        if (!svg) {
            // Create SVG if it doesn't exist
            const svgElement = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svgElement.style.position = 'absolute';
            svgElement.style.top = '0';
            svgElement.style.left = '0';
            svgElement.style.width = '100%';
            svgElement.style.height = '100%';
            svgElement.style.pointerEvents = 'none';
            svgElement.style.zIndex = '-1';
            this.canvas.appendChild(svgElement);
        }
        
        const svgContainer = this.canvas.querySelector('svg');
        svgContainer.appendChild(this.tempConnection);
        
        this.updateTempConnection(e);
    }
    
    handleMouseMove(e) {
        if (!this.connectionInProgress) return;
        
        this.updateTempConnection(e);
    }
    
    updateTempConnection(e) {
        if (!this.tempConnection) return;
        
        const sourcePort = this.getPortPosition(this.sourceNodeId, this.sourcePortId, 'output');
        if (!sourcePort) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        const path = this.calculateBezierPath(
            sourcePort.x, sourcePort.y,
            mouseX, mouseY
        );
        
        this.tempConnection.setAttribute('d', path);
    }
    
    handleMouseUp(e) {
        if (!this.connectionInProgress) return;
        
        this.connectionInProgress = false;
        
        // Check if we're dropping on an input port
        if (e.target.classList.contains('port-dot')) {
            const portElement = e.target.closest('.port');
            if (portElement && portElement.dataset.portType === 'input') {
                const targetNodeId = portElement.dataset.nodeId;
                const targetPortId = portElement.dataset.portId;
                
                // Create the connection
                this.graphState.addEdge({
                    sourceNodeId: this.sourceNodeId,
                    sourcePortId: this.sourcePortId,
                    targetNodeId: targetNodeId,
                    targetPortId: targetPortId
                });
                
                // Render the connection
                this.edgeRenderer.renderAll();
            }
        }
        
        // Remove temporary connection
        if (this.tempConnection) {
            this.tempConnection.remove();
            this.tempConnection = null;
        }
        
        this.sourceNodeId = null;
        this.sourcePortId = null;
    }
    
    getPortPosition(nodeId, portId, portType) {
        const nodeElement = document.getElementById(`node-${nodeId}`);
        if (!nodeElement) return null;
        
        const portElement = nodeElement.querySelector(`[data-port-id="${portId}"]`);
        if (!portElement) return null;
        
        const portDot = portElement.querySelector('.port-dot');
        const rect = portDot.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();
        
        return {
            x: rect.left - canvasRect.left + rect.width / 2,
            y: rect.top - canvasRect.top + rect.height / 2
        };
    }
    
    calculateBezierPath(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        
        // Control points for bezier curve
        const cp1x = x1 + dx * 0.5;
        const cp1y = y1;
        const cp2x = x1 + dx * 0.5;
        const cp2y = y2;
        
        return `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`;
    }
}
