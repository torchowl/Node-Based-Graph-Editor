class EdgeRenderer {
    constructor(graphState) {
        this.graphState = graphState;
        this.canvas = document.getElementById('graph-canvas');
    }
    
    renderAll() {
        // Clear existing connections
        const svg = this.canvas.querySelector('svg');
        if (svg) {
            svg.innerHTML = '';
        } else {
            // Create SVG container if it doesn't exist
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
        
        // Render all edges
        for (const edge of this.graphState.getAllEdges()) {
            this.renderEdge(edge);
        }
    }
    
    renderEdge(edge) {
        const sourcePos = this.getPortPosition(edge.sourceNodeId, edge.sourcePortId, 'output');
        const targetPos = this.getPortPosition(edge.targetNodeId, edge.targetPortId, 'input');
        
        if (!sourcePos || !targetPos) return;
        
        const path = this.calculateBezierPath(
            sourcePos.x, sourcePos.y,
            targetPos.x, targetPos.y
        );
        
        const connection = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        connection.classList.add('connection');
        connection.dataset.edgeId = edge.id;
        
        const pathElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        pathElement.classList.add('connection-path');
        pathElement.setAttribute('d', path);
        
        connection.appendChild(pathElement);
        
        const svg = this.canvas.querySelector('svg');
        svg.appendChild(connection);
        
        // Add click event for selection
        pathElement.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            // Edge selection would be implemented here
        });
    }
    
    updateConnectionsForNode(nodeId) {
        // Remove and re-render all connections for this node
        const edges = this.graphState.getEdgesForNode(nodeId);
        
        for (const edge of edges) {
            const connection = this.canvas.querySelector(`[data-edge-id="${edge.id}"]`);
            if (connection) {
                connection.remove();
            }
            this.renderEdge(edge);
        }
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
