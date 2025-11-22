class NodeRenderer {
    constructor(graphState, selectionManager) {
        this.graphState = graphState;
        this.selectionManager = selectionManager;
        this.canvas = document.getElementById('graph-canvas');
        this.activeEditor = null;
    }
    
    renderAll() {
        // Clear existing nodes
        const existingNodes = this.canvas.querySelectorAll('.node');
        existingNodes.forEach(node => node.remove());
        
        // Render all nodes
        for (const node of this.graphState.getAllNodes()) {
            this.renderNode(node);
        }
    }
    
    renderNode(node) {
        // Create node element
        const nodeElement = document.createElement('div');
        nodeElement.className = 'node';
        nodeElement.id = `node-${node.id}`;
        nodeElement.style.left = `${node.x}px`;
        nodeElement.style.top = `${node.y}px`;
        nodeElement.style.width = `${node.width}px`;
        nodeElement.style.height = `${node.height}px`;
        nodeElement.style.backgroundColor = node.backgroundColor;
        
        if (node.isGroup) {
            nodeElement.classList.add('group-node');
            if (this.graphState.groups.get(node.id)?.expanded) {
                nodeElement.classList.add('expanded');
            }
        }
        
        // Create node header
        const header = document.createElement('div');
        header.className = 'node-header';
        
        const title = document.createElement('div');
        title.className = 'node-title';
        title.textContent = node.title;
        title.setAttribute('contenteditable', 'true');
        
        header.appendChild(title);
        nodeElement.appendChild(header);
        
        // Create node content area
        const content = document.createElement('div');
        content.className = 'node-content';
        
        if (this.activeEditor === node.id) {
            const textarea = document.createElement('textarea');
            textarea.className = 'node-textarea';
            textarea.value = node.content;
            content.classList.add('editing');
            content.appendChild(textarea);
            
            // Add event listeners to prevent propagation
            textarea.addEventListener('blur', () => {
                this.graphState.updateNode(node.id, { content: textarea.value });
                this.activeEditor = null;
                this.renderNode(node);
            });
            
            textarea.addEventListener('keydown', (e) => {
                // Stop propagation to prevent the global keydown handler from interfering
                e.stopPropagation();
                
                if (e.key === 'Enter' && e.ctrlKey) {
                    textarea.blur();
                }
            });
            
            // Also prevent other events from propagating
            textarea.addEventListener('mousedown', (e) => {
                e.stopPropagation();
            });
            
            textarea.addEventListener('click', (e) => {
                e.stopPropagation();
            });
            
            setTimeout(() => textarea.focus(), 0);
        } else {
            const markdownContent = document.createElement('div');
            markdownContent.className = 'markdown-content';
            markdownContent.innerHTML = marked.parse(node.content);
            content.appendChild(markdownContent);
            
            // Double-click to edit
            content.addEventListener('dblclick', (e) => {
                this.activeEditor = node.id;
                this.renderNode(node);
                e.stopPropagation();
            });
        }
        
        nodeElement.appendChild(content);
        
        // Create port containers
        const portContainer = document.createElement('div');
        portContainer.className = 'port-container';
        
        // Input ports
        const inputPorts = document.createElement('div');
        inputPorts.className = 'input-ports';
        
        node.inputPorts.forEach(port => {
            const portElement = this.createPortElement(node, port, 'input');
            inputPorts.appendChild(portElement);
        });
        
        // Output ports
        const outputPorts = document.createElement('div');
        outputPorts.className = 'output-ports';
        
        node.outputPorts.forEach(port => {
            const portElement = this.createPortElement(node, port, 'output');
            outputPorts.appendChild(portElement);
        });
        
        portContainer.appendChild(inputPorts);
        portContainer.appendChild(outputPorts);
        nodeElement.appendChild(portContainer);
        
        // Add resize handle
        const resizeHandle = document.createElement('div');
        resizeHandle.className = 'resize-handle';
        nodeElement.appendChild(resizeHandle);
        
        // Add event listeners
        this.addNodeEventListeners(nodeElement, node);
        
        // Add to canvas
        this.canvas.appendChild(nodeElement);
        
        return nodeElement;
    }
    
    createPortElement(node, port, type) {
        const portElement = document.createElement('div');
        portElement.className = 'port';
        portElement.dataset.nodeId = node.id;
        portElement.dataset.portId = port.id;
        portElement.dataset.portType = type;
        
        const portDot = document.createElement('div');
        portDot.className = 'port-dot';
        
        const portLabel = document.createElement('div');
        portLabel.className = 'port-label';
        portLabel.textContent = port.label;
        
        if (type === 'input') {
            portElement.appendChild(portDot);
            portElement.appendChild(portLabel);
        } else {
            portElement.appendChild(portLabel);
            portElement.appendChild(portDot);
        }
        
        return portElement;
    }
    
    addNodeEventListeners(nodeElement, node) {
        let isDragging = false;
        let dragOffsetX, dragOffsetY;
        let startX, startY;
        
        // Mouse down on node header for dragging
        const header = nodeElement.querySelector('.node-header');
        header.addEventListener('mousedown', (e) => {
            if (e.target.getAttribute('contenteditable') === 'true') return;
            
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            dragOffsetX = startX - node.x;
            dragOffsetY = startY - node.y;
            
            e.stopPropagation();
        });
        
        // Mouse move for dragging
        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            const newX = e.clientX - dragOffsetX;
            const newY = e.clientY - dragOffsetY;
            
            this.graphState.updateNode(node.id, { x: newX, y: newY });
            nodeElement.style.left = `${newX}px`;
            nodeElement.style.top = `${newY}px`;
            
            // Update connections
            window.edgeRenderer.updateConnectionsForNode(node.id);
        });
        
        // Mouse up to stop dragging
        document.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        // Resize handling
        const resizeHandle = nodeElement.querySelector('.resize-handle');
        let isResizing = false;
        let startWidth, startHeight;
        
        resizeHandle.addEventListener('mousedown', (e) => {
            isResizing = true;
            startWidth = node.width;
            startHeight = node.height;
            startX = e.clientX;
            startY = e.clientY;
            
            e.stopPropagation();
            e.preventDefault();
        });
        
        document.addEventListener('mousemove', (e) => {
            if (!isResizing) return;
            
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            const newWidth = Math.max(200, startWidth + deltaX);
            const newHeight = Math.max(150, startHeight + deltaY);
            
            this.graphState.updateNode(node.id, { width: newWidth, height: newHeight });
            nodeElement.style.width = `${newWidth}px`;
            nodeElement.style.height = `${newHeight}px`;
        });
        
        document.addEventListener('mouseup', () => {
            isResizing = false;
        });
        
        // Selection handling
        nodeElement.addEventListener('mousedown', (e) => {
            // Don't trigger selection if we're editing content or clicking on ports
            if (e.target.classList.contains('port-dot') || 
                e.target.classList.contains('node-textarea') ||
                this.activeEditor === node.id) {
                return;
            }
            
            if (!e.ctrlKey && !e.shiftKey) {
                this.selectionManager.clearSelection();
            }
            
            this.selectionManager.selectNode(node.id);
            e.stopPropagation();
        });
        
        // Context menu
        nodeElement.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.showContextMenu(e, node);
        });
        
        // Title editing - prevent propagation
        const title = nodeElement.querySelector('.node-title');
        title.addEventListener('keydown', (e) => {
            e.stopPropagation(); // Prevent global keyboard shortcuts
            if (e.key === 'Enter') {
                e.preventDefault();
                title.blur();
            }
        });
        
        title.addEventListener('mousedown', (e) => {
            e.stopPropagation();
        });
        
        title.addEventListener('blur', () => {
            this.graphState.updateNode(node.id, { title: title.textContent });
        });
    }
    
    showContextMenu(e, node) {
        const contextMenu = document.getElementById('context-menu');
        contextMenu.style.display = 'block';
        contextMenu.style.left = `${e.pageX}px`;
        contextMenu.style.top = `${e.pageY}px`;
        
        // Clear previous event listeners
        const menuItems = contextMenu.querySelectorAll('.menu-item');
        menuItems.forEach(item => {
            item.replaceWith(item.cloneNode(true));
        });
        
        // Add new event listeners
        contextMenu.querySelector('[data-action="add-input"]').addEventListener('click', () => {
            this.graphState.addPort(node.id, 'input', {});
            this.renderNode(node);
            contextMenu.style.display = 'none';
        });
        
        contextMenu.querySelector('[data-action="add-output"]').addEventListener('click', () => {
            this.graphState.addPort(node.id, 'output', {});
            this.renderNode(node);
            contextMenu.style.display = 'none';
        });
        
        contextMenu.querySelector('[data-action="delete-node"]').addEventListener('click', () => {
            this.graphState.deleteNode(node.id);
            this.renderAll();
            contextMenu.style.display = 'none';
        });
        
        contextMenu.querySelector('[data-action="change-color"]').addEventListener('click', () => {
            const color = prompt('Enter background color (hex or rgb):', node.backgroundColor);
            if (color) {
                this.graphState.updateNode(node.id, { backgroundColor: color });
                this.renderNode(node);
            }
            contextMenu.style.display = 'none';
        });
    }
    
    // Method to check if we're currently editing
    isEditing() {
        return this.activeEditor !== null;
    }
}
