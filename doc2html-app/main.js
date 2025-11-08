// Global variables
let currentHtml = '';
let currentFileName = '';

// DOM elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const processingIndicator = document.getElementById('processingIndicator');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const fileSize = document.getElementById('fileSize');
const errorDisplay = document.getElementById('errorDisplay');
const errorMessage = document.getElementById('errorMessage');
const previewContainer = document.getElementById('previewContainer');
const htmlCodeContainer = document.getElementById('htmlCodeContainer');
const htmlCode = document.getElementById('htmlCode');
const copyBtn = document.getElementById('copyBtn');
const downloadBtn = document.getElementById('downloadBtn');
const clearBtn = document.getElementById('clearBtn');

// Initialize PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
});

function setupEventListeners() {
    // Drop zone events
    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', handleDragOver);
    dropZone.addEventListener('dragleave', handleDragLeave);
    dropZone.addEventListener('drop', handleDrop);

    // File input change
    fileInput.addEventListener('change', handleFileSelect);

    // Upload button
    uploadBtn.addEventListener('click', () => fileInput.click());

    // Action buttons
    copyBtn.addEventListener('click', copyToClipboard);
    downloadBtn.addEventListener('click', downloadHtml);
    clearBtn.addEventListener('click', clearAll);
}

function handleDragOver(e) {
    e.preventDefault();
    dropZone.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    dropZone.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        processFile(files[0]);
    }
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        processFile(file);
    }
}

function processFile(file) {
    // Validate file type
    const validTypes = ['.docx', '.pdf'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!validTypes.includes(fileExtension)) {
        showError('Unsupported file type. Please upload a DOCX or PDF file.');
        return;
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB in bytes
    if (file.size > maxSize) {
        showError('File size exceeds 10MB limit. Please choose a smaller file.');
        return;
    }

    // Show file info
    currentFileName = file.name;
    fileName.textContent = file.name;
    fileSize.textContent = formatFileSize(file.size);
    fileInfo.classList.remove('hidden');
    hideError();

    // Start processing
    showProcessing();
    
    // Process based on file type
    if (fileExtension === '.docx') {
        processDocx(file);
    } else if (fileExtension === '.pdf') {
        processPdf(file);
    }
}

async function processDocx(file) {
    try {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
        
        if (result.value) {
            const cleanHtml = cleanupHtml(result.value);
            displayResult(cleanHtml);
            
            // Show warnings if any
            if (result.messages && result.messages.length > 0) {
                console.warn('Conversion warnings:', result.messages);
            }
        } else {
            throw new Error('No content could be extracted from the DOCX file.');
        }
    } catch (error) {
        console.error('DOCX processing error:', error);
        showError('Failed to process DOCX file: ' + error.message);
    } finally {
        hideProcessing();
    }
}

async function processPdf(file) {
    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        
        let fullText = '';
        
        // Extract text from all pages
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const textContent = await page.getTextContent();
            
            // Process text items and maintain structure
            let pageText = '';
            let lastY = null;
            
            textContent.items.forEach((item, index) => {
                const currentY = item.transform[5];
                
                // Add line break if Y position changed significantly (new line)
                if (lastY !== null && Math.abs(lastY - currentY) > 5) {
                    pageText += '\n';
                }
                
                pageText += item.str;
                
                // Add space if next item is on same line
                if (index < textContent.items.length - 1) {
                    const nextItem = textContent.items[index + 1];
                    const nextY = nextItem.transform[5];
                    if (Math.abs(currentY - nextY) <= 5) {
                        pageText += ' ';
                    }
                }
                
                lastY = currentY;
            });
            
            fullText += pageText + '\n\n';
        }
        
        if (fullText.trim()) {
            const htmlContent = convertTextToHtml(fullText);
            displayResult(htmlContent);
        } else {
            throw new Error('No text content could be extracted from the PDF file.');
        }
    } catch (error) {
        console.error('PDF processing error:', error);
        showError('Failed to process PDF file: ' + error.message);
    } finally {
        hideProcessing();
    }
}

function convertTextToHtml(text) {
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    let html = '';
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Skip empty lines
        if (!line) continue;
        
        // Detect headings (lines that are short, in caps, or followed by empty line)
        if (isHeading(line, lines, i)) {
            const level = getHeadingLevel(line);
            html += `<h${level}>${escapeHtml(line)}</h${level}>\n`;
        }
        // Detect list items
        else if (isListItem(line)) {
            html += `<li>${escapeHtml(line.replace(/^[\s\-\*\•]\s*/, ''))}</li>\n`;
        }
        // Regular paragraph
        else {
            html += `<p>${escapeHtml(line)}</p>\n`;
        }
    }
    
    // Wrap consecutive list items in ul tags
    html = wrapListItems(html);
    
    return html;
}

function isHeading(line, lines, index) {
    // Check if line is likely a heading
    const isShort = line.length < 60;
    const isAllCaps = line === line.toUpperCase() && line.length > 3;
    const hasNoEndPunctuation = !line.match(/[.!?]$/);
    const nextLineEmpty = index + 1 < lines.length && lines[index + 1].trim() === '';
    
    return (isShort && hasNoEndPunctuation) || isAllCaps || nextLineEmpty;
}

function getHeadingLevel(line) {
    // Simple heuristic for heading levels
    if (line.length < 20) return 1;
    if (line.length < 40) return 2;
    return 3;
}

function isListItem(line) {
    return /^[\s\-\*\•]\s+/.test(line);
}

function wrapListItems(html) {
    return html.replace(/(<li>.*?<\/li>\n)+/g, (match) => {
        return `<ul>\n${match}</ul>\n`;
    });
}

function cleanupHtml(html) {
    // Remove empty paragraphs and clean up spacing
    return html
        .replace(/<p><\/p>/g, '')
        .replace(/<p>\s*<\/p>/g, '')
        .replace(/\n\s*\n/g, '\n')
        .trim();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function displayResult(html) {
    currentHtml = html;
    
    // Show preview
    previewContainer.innerHTML = html;
    
    // Show HTML code
    htmlCode.textContent = html;
    htmlCodeContainer.classList.remove('hidden');
    
    // Show action buttons
    copyBtn.classList.remove('hidden');
    downloadBtn.classList.remove('hidden');
    clearBtn.classList.remove('hidden');
    
    // Update preview container styling
    previewContainer.classList.remove('bg-gray-50');
    previewContainer.classList.add('bg-white');
}

function copyToClipboard() {
    navigator.clipboard.writeText(currentHtml).then(() => {
        // Show success feedback
        const originalText = copyBtn.textContent;
        copyBtn.textContent = 'Copied!';
        copyBtn.classList.remove('bg-green-600', 'hover:bg-green-700');
        copyBtn.classList.add('bg-green-800');
        
        setTimeout(() => {
            copyBtn.textContent = originalText;
            copyBtn.classList.remove('bg-green-800');
            copyBtn.classList.add('bg-green-600', 'hover:bg-green-700');
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy to clipboard:', err);
        showError('Failed to copy to clipboard. Please select and copy the HTML code manually.');
    });
}

function downloadHtml() {
    const blob = new Blob([currentHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    
    a.href = url;
    a.download = currentFileName.replace(/\.[^/.]+$/, '') + '.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function clearAll() {
    // Reset all states
    currentHtml = '';
    currentFileName = '';
    
    // Hide elements
    fileInfo.classList.add('hidden');
    htmlCodeContainer.classList.add('hidden');
    copyBtn.classList.add('hidden');
    downloadBtn.classList.add('hidden');
    clearBtn.classList.add('hidden');
    hideError();
    
    // Reset preview
    previewContainer.innerHTML = '<p class="text-gray-500 text-center">Upload a file to see the HTML preview here</p>';
    previewContainer.classList.remove('bg-white');
    previewContainer.classList.add('bg-gray-50');
    
    // Reset file input
    fileInput.value = '';
}

function showProcessing() {
    processingIndicator.classList.remove('hidden');
    uploadBtn.disabled = true;
    uploadBtn.classList.add('opacity-50', 'cursor-not-allowed');
}

function hideProcessing() {
    processingIndicator.classList.add('hidden');
    uploadBtn.disabled = false;
    uploadBtn.classList.remove('opacity-50', 'cursor-not-allowed');
}

function showError(message) {
    errorMessage.textContent = message;
    errorDisplay.classList.remove('hidden');
}

function hideError() {
    errorDisplay.classList.add('hidden');
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
