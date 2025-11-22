class MarkdownRenderer {
    constructor() {
        // Marked.js is already included via CDN in HTML
        // Configure marked options if needed
        marked.setOptions({
            breaks: true,
            gfm: true
        });
    }
    
    render(markdownText) {
        return marked.parse(markdownText);
    }
    
    // Additional utility methods for Markdown processing can be added here
}
