class NodeGraphEditor {
    constructor() {
        // Initialize core components
        this.graphState = new GraphState();
        this.selectionManager = new SelectionManager(this.graphState);
        this.markdownRenderer = new MarkdownRenderer();
        
        // Initialize renderers
        this.nodeRenderer = new NodeRenderer(this.graphState, this.selectionManager);
        this.edgeRenderer = new EdgeRenderer(this.graphState);
        this.portRenderer = new PortRenderer(this.graphState, this.edgeRenderer);
        this.frameManager = new FrameManager(this.graphState, this.selectionManager);
        this.canvasRenderer = new CanvasRenderer(this.graphState, this.selectionManager);
        this.groupManager = new GroupManager(this.graphState, this.nodeRenderer);
        
        // Initialize utilities
        this.persistence = new Persistence(this.graphState);
        this.undoRedo = new UndoRedo(this.graphState);
        this.exportImport = new ExportImport(this.graphState);
        
        // Make edgeRenderer globally available for node movement updates
        window.edgeRenderer = this.edgeRenderer;
    }
    
    initialize() {
        // Load saved state
        this.persistence.load();
        
        // Initialize components
        this.portRenderer.initialize();
        this.canvasRenderer.initialize();
        
        // Render initial state
        this.renderAll();
        
        // Set up event listeners for UI controls
        this.setupEventListeners();
        
        // Enable auto-save
        this.persistence.enableAutoSave();
        
        console.log('Node Graph Editor initialized');
    }
    
    renderAll() {
        this.frameManager.renderAll();
        this.nodeRenderer.renderAll();
        this.edgeRenderer.renderAll();
        this.selectionManager.updateSelectionVisuals();
    }
    
    setupEventListeners() {
        // Toolbar buttons
        document.getElementById('add-node').addEventListener('click', () => {
            this.addNewNode();
        });
        
        document.getElementById('add-frame').addEventListener('click', () => {
            this.addNewFrame();
        });
        
        document.getElementById('group-selected').addEventListener('click', () => {
            this.groupSelectedNodes();
        });
        
        document.getElementById('ungroup-selected').addEventListener('click', () => {
            this.ungroupSelectedNodes();
        });
        
        document.getElementById('export-graph').addEventListener('click', () => {
            this.exportImport.exportGraph();
        });
        
        document.getElementById('import-graph').addEventListener('click', () => {
            this.exportImport.triggerImport().then(() => {
                this.renderAll();
            });
        });
        
        document.getElementById('undo-btn').addEventListener('click', () => {
            if (this.undoRedo.undo()) {
                this.renderAll();
            }
        });
        
        document.getElementById('redo-btn').addEventListener('click', () => {
            if (this.undoRedo.redo()) {
                this.renderAll();
            }
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Don't process keyboard shortcuts if we're editing content
            if (this.isEditingContent()) {
                return;
            }
            
            // Delete selected nodes
            if (e.key === 'Delete' || e.key === 'Backspace') {
                this.deleteSelectedNodes();
            }
            
            // Undo/Redo with Ctrl+Z/Ctrl+Y
            if (e.ctrlKey || e.metaKey) {
                if (e.key === 'z') {
                    e.preventDefault();
                    if (this.undoRedo.undo()) {
                        this.renderAll();
                    }
                } else if (e.key === 'y') {
                    e.preventDefault();
                    if (this.undoRedo.redo()) {
                        this.renderAll();
                    }
                }
            }
            
            // Group/Ungroup with Ctrl+G/Ctrl+Shift+G
            if (e.ctrlKey || e.metaKey) {
                if (e.key === 'g') {
                    e.preventDefault();
                    if (e.shiftKey) {
                        this.ungroupSelectedNodes();
                    } else {
                        this.groupSelectedNodes();
                    }
                }
            }
        });
        
        // Close context menu when clicking elsewhere
        document.addEventListener('click', (e) => {
            const contextMenu = document.getElementById('context-menu');
            if (contextMenu && !contextMenu.contains(e.target)) {
                contextMenu.style.display = 'none';
            }
        });
    }
    
    addNewNode() {
        const newNode = this.graphState.addNode({
            title: 'New Node',
            x: 100,
            y: 100,
            content: '# New Node\nStart editing this content...',
            backgroundColor: '#2d2d30'
        });
        
        this.undoRedo.onGraphChange();
        this.nodeRenderer.renderNode(newNode);
    }
    
    addNewFrame() {
        const newFrame = this.frameManager.createFrame(200, 200, 400, 300, 'New Frame');
        this.undoRedo.onGraphChange();
    }
    
    groupSelectedNodes() {
        const selectedNodes = this.selectionManager.getSelectedNodes();
        if (selectedNodes.length > 0) {
            const nodeIds = selectedNodes.map(node => node.id);
            this.groupManager.createGroup(nodeIds, 'Group');
            this.undoRedo.onGraphChange();
            this.renderAll();
        }
    }
    
    ungroupSelectedNodes() {
        const selectedNodes = this.selectionManager.getSelectedNodes();
        for (const node of selectedNodes) {
            if (node.isGroup) {
                this.groupManager.ungroup(node.id);
            }
        }
        this.undoRedo.onGraphChange();
        this.renderAll();
    }
    
    deleteSelectedNodes() {
        const selectedNodes = this.selectionManager.getSelectedNodes();
        for (const node of selectedNodes) {
            this.graphState.deleteNode(node.id);
        }
        this.undoRedo.onGraphChange();
        this.renderAll();
    }
    
    // Check if we're currently editing any content (markdown or titles)
    isEditingContent() {
        // Check if any node is in markdown edit mode
        if (this.nodeRenderer.activeEditor !== null) {
            return true;
        }
        
        // Check if any contenteditable element is focused
        const activeElement = document.activeElement;
        if (activeElement && (
            activeElement.getAttribute('contenteditable') === 'true' ||
            activeElement.classList.contains('node-textarea') ||
            activeElement.tagName === 'TEXTAREA' ||
            activeElement.tagName === 'INPUT'
        )) {
            return true;
        }
        
        return false;
    }
}

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const app = new NodeGraphEditor();
    app.initialize();
    window.app = app; // Make app globally available for debugging
});
