# Doc2HTML Converter

A lightweight, client-side web application that converts DOCX and PDF files to clean, structured HTML.

## Features

- **File Upload**: Drag-and-drop or click to upload DOCX and PDF files
- **Smart Conversion**: 
  - DOCX files converted using mammoth.js with structure preservation
  - PDF files converted using pdf.js with intelligent text extraction
- **HTML Preview**: Live preview of generated HTML with proper formatting
- **Copy & Download**: Easy copying to clipboard and HTML file download
- **Clean UI**: Responsive design with TailwindCSS
- **Error Handling**: Comprehensive validation and error messages
- **File Size Limit**: Supports files up to 10MB

## Supported File Types

- `.docx` - Microsoft Word documents
- `.pdf` - Portable Document Format files

## How to Use

1. Open `index.html` in your web browser
2. Upload a file by:
   - Dragging and dropping it onto the upload zone
   - Clicking "Choose File" to browse for a file
3. Wait for the conversion to complete
4. Preview the generated HTML in the right panel
5. Use the action buttons to:
   - **Copy HTML**: Copy the generated HTML to your clipboard
   - **Download**: Save the HTML as a file
   - **Clear**: Reset the application

## Technical Details

### Dependencies
- **TailwindCSS**: Styling framework (loaded via CDN)
- **mammoth.js**: DOCX to HTML conversion
- **pdf.js**: PDF text extraction

### File Structure
```
doc2html-app/
├── index.html          # Main application file
├── main.js            # JavaScript logic
├── README.md          # This file
├── libs/              # External libraries (if downloaded locally)
└── assets/            # Static assets
```

### Conversion Logic

#### DOCX Files
- Uses mammoth.js to extract content with formatting
- Preserves headings, paragraphs, lists, and basic styling
- Maintains document structure and hierarchy

#### PDF Files
- Uses pdf.js to extract text content
- Analyzes text positioning to maintain line breaks
- Applies heuristics to detect headings and lists
- Converts plain text to structured HTML

### HTML Output
The generated HTML includes:
- Semantic heading tags (`<h1>`, `<h2>`, `<h3>`)
- Paragraph tags (`<p>`)
- Unordered lists (`<ul>`, `<li>`)
- Proper text escaping for security

## Browser Compatibility

- Modern browsers with ES6+ support
- Chrome, Firefox, Safari, Edge
- Requires JavaScript enabled

## Deployment

This is a static web application that can be deployed to:
- **GitHub Pages**
- **Netlify**
- **Vercel**
- **Any static hosting service**

Simply upload the files to your hosting provider - no server-side processing required!

## Development

To modify or extend the application:

1. Edit `index.html` for UI changes
2. Modify `main.js` for functionality updates
3. Test locally by opening `index.html` in a browser

### Adding New File Types

To support additional file types:

1. Add the file extension to the `validTypes` array in `processFile()`
2. Create a new processing function (e.g., `processTxt()`)
3. Add the conversion logic to the file type detection in `processFile()`

## Limitations

- 10MB file size limit
- Client-side processing only (no server required)
- PDF conversion quality depends on the source document structure
- Complex formatting in DOCX files may not be fully preserved

## Author

Created by **Ayad Zakaria** - A lightweight, efficient solution for document conversion needs.

## License

This project is open source and available under the MIT License.
