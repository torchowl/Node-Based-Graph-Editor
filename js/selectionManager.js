class SelectionManager {
    constructor(graphState) {
        this.graphState = graphState;
        this.selectedNodes = new Set();
        this.selectedFrames = new Set();
        this.selectedEdges = new Set();
    }
    
    selectNode(nodeId) {
        this.selectedNodes.add(nodeId);
        this.updateSelectionVisuals();
    }
    
    selectFrame(frameId) {
        this.selectedFrames.add(frameId);
        this.updateSelectionVisuals();
    }
    
    selectEdge(edgeId) {
        this.selectedEdges.add(edgeId);
        this.updateSelectionVisuals();
    }
    
    deselectNode(nodeId) {
        this.selectedNodes.delete(nodeId);
        this.updateSelectionVisuals();
    }
    
    deselectFrame(frameId) {
        this.selectedFrames.delete(frameId);
        this.updateSelectionVisuals();
    }
    
    deselectEdge(edgeId) {
        this.selectedEdges.delete(edgeId);
        this.updateSelectionVisuals();
    }
    
    clearSelection() {
        this.selectedNodes.clear();
        this.selectedFrames.clear();
        this.selectedEdges.clear();
        this.updateSelectionVisuals();
    }
    
    getSelectedNodes() {
        return Array.from(this.selectedNodes).map(id => this.graphState.getNode(id));
    }
    
    getSelectedFrames() {
        return Array.from(this.selectedFrames).map(id => this.graphState.frames.get(id));
    }
    
    updateSelectionVisuals() {
        // Update node selection visuals
        const allNodes = document.querySelectorAll('.node');
        allNodes.forEach(nodeElement => {
            const nodeId = nodeElement.id.replace('node-', '');
            if (this.selectedNodes.has(nodeId)) {
                nodeElement.classList.add('selected');
            } else {
                nodeElement.classList.remove('selected');
            }
        });
        
        // Update frame selection visuals
        const allFrames = document.querySelectorAll('.frame');
        allFrames.forEach(frameElement => {
            const frameId = frameElement.id.replace('frame-', '');
            if (this.selectedFrames.has(frameId)) {
                frameElement.classList.add('selected');
            } else {
                frameElement.classList.remove('selected');
            }
        });
        
        // Update edge selection visuals
        const allEdges = document.querySelectorAll('.connection');
        allEdges.forEach(edgeElement => {
            const edgeId = edgeElement.dataset.edgeId;
            if (this.selectedEdges.has(edgeId)) {
                edgeElement.classList.add('selected');
            } else {
                edgeElement.classList.remove('selected');
            }
        });
    }
    
    // Move selected nodes
    moveSelectedNodes(deltaX, deltaY) {
        for (const nodeId of this.selectedNodes) {
            const node = this.graphState.getNode(nodeId);
            if (node) {
                this.graphState.updateNode(nodeId, {
                    x: node.x + deltaX,
                    y: node.y + deltaY
                });
                
                // Update node element position
                const nodeElement = document.getElementById(`node-${nodeId}`);
                if (nodeElement) {
                    nodeElement.style.left = `${node.x + deltaX}px`;
                    nodeElement.style.top = `${node.y + deltaY}px`;
                }
                
                // Update connections
                window.edgeRenderer.updateConnectionsForNode(nodeId);
            }
        }
    }
}
