class Persistence {
    constructor(graphState) {
        this.graphState = graphState;
        this.storageKey = 'nodeGraphEditor';
    }
    
    save() {
        const data = this.graphState.serialize();
        localStorage.setItem(this.storageKey, JSON.stringify(data));
        return true;
    }
    
    load() {
        const dataStr = localStorage.getItem(this.storageKey);
        if (!dataStr) return false;
        
        try {
            const data = JSON.parse(dataStr);
            this.graphState.deserialize(data);
            return true;
        } catch (e) {
            console.error('Failed to load graph data:', e);
            return false;
        }
    }
    
    clear() {
        localStorage.removeItem(this.storageKey);
        return true;
    }
    
    // Auto-save functionality
    enableAutoSave(interval = 5000) {
        setInterval(() => {
            this.save();
        }, interval);
    }
}
