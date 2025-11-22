class GraphState {
    constructor() {
        this.nodes = new Map();
        this.edges = new Map();
        this.frames = new Map();
        this.groups = new Map();
        this.nextId = 1;
        
        // Initialize with a sample node for testing
        this.addNode({
            id: this.generateId(),
            title: 'Sample Node',
            x: 100,
            y: 100,
            width: 250,
            height: 200,
            content: '# Welcome\nThis is a **sample** node with *Markdown* support.',
            backgroundColor: '#2d2d30',
            inputPorts: [
                { id: this.generateId(), label: 'Input 1', order: 0, type: 'any' },
                { id: this.generateId(), label: 'Input 2', order: 1, type: 'any' }
            ],
            outputPorts: [
                { id: this.generateId(), label: 'Output 1', order: 0, type: 'any' }
            ]
        });
    }
    
    generateId() {
        return `id_${this.nextId++}`;
    }
    
    // Node management
    addNode(nodeData) {
        const id = nodeData.id || this.generateId();
        const node = {
            id,
            title: nodeData.title || 'Untitled Node',
            x: nodeData.x || 0,
            y: nodeData.y || 0,
            width: nodeData.width || 250,
            height: nodeData.height || 200,
            content: nodeData.content || '',
            backgroundColor: nodeData.backgroundColor || '#2d2d30',
            inputPorts: nodeData.inputPorts || [],
            outputPorts: nodeData.outputPorts || [],
            groupId: nodeData.groupId || null,
            isGroup: nodeData.isGroup || false
        };
        
        this.nodes.set(id, node);
        return node;
    }
    
    getNode(id) {
        return this.nodes.get(id);
    }
    
    updateNode(id, updates) {
        const node = this.nodes.get(id);
        if (node) {
            Object.assign(node, updates);
            return true;
        }
        return false;
    }
    
    deleteNode(id) {
        // Remove all edges connected to this node
        for (const [edgeId, edge] of this.edges) {
            if (edge.sourceNodeId === id || edge.targetNodeId === id) {
                this.edges.delete(edgeId);
            }
        }
        
        // If it's a group node, handle internal nodes
        if (this.groups.has(id)) {
            const group = this.groups.get(id);
            for (const nodeId of group.nodeIds) {
                this.deleteNode(nodeId);
            }
            this.groups.delete(id);
        }
        
        return this.nodes.delete(id);
    }
    
    // Port management
    addPort(nodeId, portType, portData) {
        const node = this.nodes.get(nodeId);
        if (!node) return null;
        
        const port = {
            id: portData.id || this.generateId(),
            label: portData.label || `Port ${node[portType + 'Ports'].length + 1}`,
            order: portData.order || node[portType + 'Ports'].length,
            type: portData.type || 'any'
        };
        
        node[portType + 'Ports'].push(port);
        return port;
    }
    
    deletePort(nodeId, portType, portId) {
        const node = this.nodes.get(nodeId);
        if (!node) return false;
        
        const portIndex = node[portType + 'Ports'].findIndex(p => p.id === portId);
        if (portIndex === -1) return false;
        
        // Remove any edges connected to this port
        for (const [edgeId, edge] of this.edges) {
            if (
                (edge.sourceNodeId === nodeId && edge.sourcePortId === portId && portType === 'output') ||
                (edge.targetNodeId === nodeId && edge.targetPortId === portId && portType === 'input')
            ) {
                this.edges.delete(edgeId);
            }
        }
        
        node[portType + 'Ports'].splice(portIndex, 1);
        return true;
    }
    
    // Edge management
    addEdge(edgeData) {
        const id = edgeData.id || this.generateId();
        const edge = {
            id,
            sourceNodeId: edgeData.sourceNodeId,
            sourcePortId: edgeData.sourcePortId,
            targetNodeId: edgeData.targetNodeId,
            targetPortId: edgeData.targetPortId
        };
        
        this.edges.set(id, edge);
        return edge;
    }
    
    deleteEdge(id) {
        return this.edges.delete(id);
    }
    
    getEdgesForNode(nodeId) {
        const edges = [];
        for (const [id, edge] of this.edges) {
            if (edge.sourceNodeId === nodeId || edge.targetNodeId === nodeId) {
                edges.push(edge);
            }
        }
        return edges;
    }
    
    // Frame management
    addFrame(frameData) {
        const id = frameData.id || this.generateId();
        const frame = {
            id,
            title: frameData.title || 'Untitled Frame',
            x: frameData.x || 0,
            y: frameData.y || 0,
            width: frameData.width || 400,
            height: frameData.height || 300,
            color: frameData.color || 'rgba(45, 45, 48, 0.3)',
            nodeIds: frameData.nodeIds || []
        };
        
        this.frames.set(id, frame);
        return frame;
    }
    
    updateFrame(id, updates) {
        const frame = this.frames.get(id);
        if (frame) {
            Object.assign(frame, updates);
            return true;
        }
        return false;
    }
    
    deleteFrame(id) {
        return this.frames.delete(id);
    }
    
    // Group management
    createGroup(nodeIds, groupData = {}) {
        const groupId = groupData.id || this.generateId();
        
        // Create the group node
        const groupNode = this.addNode({
            id: groupId,
            title: groupData.title || 'Group',
            x: groupData.x || 0,
            y: groupData.y || 0,
            width: groupData.width || 300,
            height: groupData.height || 200,
            content: groupData.content || '',
            backgroundColor: groupData.backgroundColor || '#0e639c',
            isGroup: true
        });
        
        // Create the group data structure
        const group = {
            id: groupId,
            nodeIds: [...nodeIds],
            inputPorts: groupData.inputPorts || [],
            outputPorts: groupData.outputPorts || [],
            internalEdges: [],
            expanded: false
        };
        
        // Move nodes inside the group
        for (const nodeId of nodeIds) {
            const node = this.nodes.get(nodeId);
            if (node) {
                node.groupId = groupId;
            }
        }
        
        this.groups.set(groupId, group);
        return groupNode;
    }
    
    deleteGroup(groupId) {
        const group = this.groups.get(groupId);
        if (!group) return false;
        
        // Move nodes out of the group
        for (const nodeId of group.nodeIds) {
            const node = this.nodes.get(nodeId);
            if (node) {
                node.groupId = null;
            }
        }
        
        // Delete the group node
        this.nodes.delete(groupId);
        this.groups.delete(groupId);
        
        return true;
    }
    
    // Utility methods
    getAllNodes() {
        return Array.from(this.nodes.values());
    }
    
    getAllEdges() {
        return Array.from(this.edges.values());
    }
    
    getAllFrames() {
        return Array.from(this.frames.values());
    }
    
    getAllGroups() {
        return Array.from(this.groups.values());
    }
    
    // Serialization for persistence
    serialize() {
        return {
            nodes: this.getAllNodes(),
            edges: this.getAllEdges(),
            frames: this.getAllFrames(),
            groups: this.getAllGroups(),
            nextId: this.nextId
        };
    }
    
    deserialize(data) {
        this.nodes.clear();
        this.edges.clear();
        this.frames.clear();
        this.groups.clear();
        
        this.nextId = data.nextId || 1;
        
        // Recreate nodes
        for (const nodeData of data.nodes) {
            this.nodes.set(nodeData.id, nodeData);
        }
        
        // Recreate edges
        for (const edgeData of data.edges) {
            this.edges.set(edgeData.id, edgeData);
        }
        
        // Recreate frames
        for (const frameData of data.frames) {
            this.frames.set(frameData.id, frameData);
        }
        
        // Recreate groups
        for (const groupData of data.groups) {
            this.groups.set(groupData.id, groupData);
        }
    }
}
