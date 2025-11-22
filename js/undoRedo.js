class UndoRedo {
    constructor(graphState) {
        this.graphState = graphState;
        this.undoStack = [];
        this.redoStack = [];
        this.maxStackSize = 50;
        
        // Store initial state
        this.saveState();
    }
    
    saveState() {
        const state = this.graphState.serialize();
        this.undoStack.push(state);
        
        // Limit stack size
        if (this.undoStack.length > this.maxStackSize) {
            this.undoStack.shift();
        }
        
        // Clear redo stack when new action is performed
        this.redoStack = [];
    }
    
    undo() {
        if (this.undoStack.length < 2) return false; // Need at least initial + one action
        
        // Current state moves to redo stack
        this.redoStack.push(this.undoStack.pop());
        
        // Restore previous state
        const previousState = this.undoStack[this.undoStack.length - 1];
        this.graphState.deserialize(previousState);
        
        return true;
    }
    
    redo() {
        if (this.redoStack.length === 0) return false;
        
        // Get state from redo stack
        const state = this.redoStack.pop();
        this.undoStack.push(state);
        this.graphState.deserialize(state);
        
        return true;
    }
    
    // Call this after any significant graph modification
    onGraphChange() {
        this.saveState();
    }
}
