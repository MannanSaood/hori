import { useState, useRef, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { FileText, Download, Upload, Move, Type, Plus, Trash2, GripHorizontal, Bold, Italic } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import { Rnd } from 'react-rnd';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

const VisualReports = () => {
    // State
    const [fields, setFields] = useState([
        { id: 'date', label: 'Date', value: new Date().toLocaleDateString(), x: 50, y: 150, width: 200, height: 40, fontFamily: 'Helvetica', fontSize: 10, isBold: false, isItalic: false },
        { id: 'subject', label: 'Subject', value: 'Subject: ', x: 50, y: 200, width: 400, height: 40, fontFamily: 'Helvetica', fontSize: 12, isBold: true, isItalic: false },
        { id: 'content', label: 'Report Content', value: '', x: 50, y: 260, width: 500, height: 200, fontFamily: 'Helvetica', fontSize: 11, isBold: false, isItalic: false },
    ]);

    const [templateFile, setTemplateFile] = useState(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const previewContainerRef = useRef(null);
    const [numPages, setNumPages] = useState(null);

    // Actions
    const handleAddField = () => {
        const newId = `field_${Date.now()}`;
        setFields([...fields, {
            id: newId,
            label: 'New Text',
            value: '',
            x: 100, y: 100, // Default spawn position
            width: 300, height: 60,
            fontFamily: 'Helvetica', fontSize: 11, isBold: false, isItalic: false
        }]);
    };

    const handleDeleteField = (id) => {
        setFields(fields.filter(f => f.id !== id));
    };

    const updateField = (id, updates) => {
        setFields(fields.map(f => f.id === id ? { ...f, ...updates } : f));
    };

    const handleTemplateUpload = (e) => {
        const file = e.target.files[0];
        if (file && file.type === 'application/pdf') {
            setTemplateFile(file);
        }
    };

    // PDF Generation
    const generatePDF = async () => {
        setIsGenerating(true);
        try {
            if (templateFile) {
                await generateWithVisualLayout();
            } else {
                alert("Please upload a template first to use the visual generator.");
            }
        } catch (error) {
            console.error(error);
            alert("Failed to generate PDF");
        } finally {
            setIsGenerating(false);
        }
    };

    const resolveFont = async (pdfDoc, family, isBold, isItalic) => {
        let fontName;
        // Map to StandardFonts
        // Helvetica, HelveticaBold, HelveticaOblique, HelveticaBoldOblique
        // TimesRoman, TimesRomanBold, TimesRomanItalic, TimesRomanBoldItalic
        // Courier, CourierBold, CourierOblique, CourierBoldOblique

        const base = family === 'Times' ? 'TimesRoman' : family === 'Courier' ? 'Courier' : 'Helvetica';

        if (isBold && isItalic) {
            fontName = base === 'TimesRoman' ? 'TimesRomanBoldItalic' : `${base}BoldOblique`;
            if (base === 'Courier') fontName = 'CourierBoldOblique'; // Correct standard name? Yes.
        } else if (isBold) {
            fontName = base === 'TimesRoman' ? 'TimesRomanBold' : `${base}Bold`;
        } else if (isItalic) {
            fontName = base === 'TimesRoman' ? 'TimesRomanItalic' : `${base}Oblique`;
        } else {
            fontName = base;
        }

        return await pdfDoc.embedFont(StandardFonts[fontName]);
    };

    const generateWithVisualLayout = async () => {
        const templateBytes = await templateFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(templateBytes);

        // We assume page 1 is the template
        const [templatePage] = await new PDFDocument.create().then(d => d.copyPages(pdfDoc, [0])).catch(() => pdfDoc.copyPages(pdfDoc, [0]));

        // Actually, easiest way to duplicate pages is to keep the original doc open and copy form it.
        // Let's create a NEW doc, copy the template page, and use it.
        const newPdf = await PDFDocument.create();

        // Embed all necessary fonts for this document upfront? Or on demand.
        // PDF-lib sharing fonts across pages is best done by embedding in the doc once.
        // We'll simplisticly embed per field call (pdf-lib caches if same instance) 
        // OR better: embed all variants we need.
        // Let's rely on helper to embed into newPdf. (Note: fonts must be embedded in the doc being saved)

        // Helper execution context
        const embedFontForDoc = async (f, b, i) => resolveFont(newPdf, f, b, i);

        // Copy template page to start
        const [tmpl] = await newPdf.copyPages(pdfDoc, [0]);
        let currentPage = newPdf.addPage(tmpl);

        const { width: pdfPageWidth, height: pdfPageHeight } = tmpl.getSize();
        const renderedWidth = previewContainerRef.current ? previewContainerRef.current.offsetWidth : 600;
        const scale = pdfPageWidth / renderedWidth;

        for (const field of fields) {
            if (!field.value) continue;

            const pdfX = field.x * scale;
            const pdfYInit = pdfPageHeight - (field.y * scale) - (field.fontSize - 2); // Adjust for baseline roughly
            const pdfWidth = field.width * scale;

            const font = await embedFontForDoc(field.fontFamily, field.isBold, field.isItalic);
            const fontSize = parseInt(field.fontSize);

            const textLines = splitTextIntoLines(field.value, pdfWidth, font, fontSize);

            let currentY = pdfYInit;

            for (const line of textLines) {
                if (currentY < 50) {
                    // Add new page (copy of template)
                    const [newPageTmpl] = await newPdf.copyPages(pdfDoc, [0]);
                    currentPage = newPdf.addPage(newPageTmpl);
                    currentY = pdfPageHeight - 50;
                }

                currentPage.drawText(line, {
                    x: pdfX,
                    y: currentY,
                    size: fontSize,
                    font: font,
                    color: rgb(0, 0, 0)
                });
                currentY -= (fontSize * 1.2); // Line height 1.2em
            }
        }

        const pdfBytes = await newPdf.save();
        triggerDownload(pdfBytes, "Custom_Report");
    };

    const triggerDownload = (bytes, filename) => {
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${filename}_${Date.now()}.pdf`;
        link.click();
    };

    const splitTextIntoLines = (text, maxWidth, font, fontSize) => {
        if (!text) return [];
        const paragraphs = text.split('\n');
        const lines = [];

        for (const paragraph of paragraphs) {
            const words = paragraph.split(' ');
            let currentLine = '';
            for (const word of words) {
                const testLine = currentLine ? `${currentLine} ${word}` : word;
                const width = font.widthOfTextAtSize(testLine, fontSize);
                if (width > maxWidth && currentLine) {
                    lines.push(currentLine);
                    currentLine = word;
                } else {
                    currentLine = testLine;
                }
            }
            if (currentLine) lines.push(currentLine);
            else if (paragraph === '') lines.push('');
        }
        return lines;
    };

    // Helper for CSS font styles
    const getCssFont = (family) => {
        if (family === 'Times') return 'font-serif';
        if (family === 'Courier') return 'font-mono';
        return 'font-sans';
    };

    return (
        <div className="h-[calc(100vh-100px)] flex flex-col gap-4">
            {/* Toolbar */}
            <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm shrink-0">
                <div>
                    <h2 className="text-xl font-bold text-slate-900">Visual PDF Editor</h2>
                    <p className="text-slate-500 text-sm">Design reports. Click box logic to edit styles.</p>
                </div>
                <div className="flex gap-3">
                    {!templateFile && (
                        <label className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg cursor-pointer hover:bg-slate-200 transition text-sm font-medium">
                            <Upload className="w-4 h-4" /> <span>Upload Template</span>
                            <input type="file" accept="application/pdf" className="hidden" onChange={handleTemplateUpload} />
                        </label>
                    )}
                    <button onClick={handleAddField} className="flex items-center gap-2 px-4 py-2 bg-[#136f6a]/10 text-[#136f6a] rounded-lg hover:bg-[#136f6a]/20 transition text-sm font-medium">
                        <Plus className="w-4 h-4" /> Add Text Box
                    </button>
                    <button onClick={generatePDF} disabled={!templateFile || isGenerating} className="flex items-center gap-2 px-6 py-2 bg-[#0f172a] text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 text-sm font-medium">
                        <Download className="w-4 h-4" /> {isGenerating ? 'Generating...' : 'Download PDF'}
                    </button>
                </div>
            </div>

            <div className="grid lg:grid-cols-[300px_1fr] gap-6 flex-1 min-h-0">
                {/* Left Panel: Fields Manager with Styling */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-slate-100 bg-slate-50">
                        <h3 className="font-semibold text-slate-800">Fields & Styles</h3>
                    </div>
                    <div className="overflow-y-auto p-4 space-y-4 flex-1">
                        {fields.map((field) => (
                            <div key={field.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-sm hover:border-[#136f6a]/50 transition-colors group">
                                {/* Header: Label & Delete */}
                                <div className="flex justify-between items-center gap-2 mb-3">
                                    <input
                                        value={field.label}
                                        onChange={(e) => updateField(field.id, { label: e.target.value })}
                                        className="font-bold text-slate-700 bg-transparent focus:outline-none w-full"
                                    />
                                    <button onClick={() => handleDeleteField(field.id)} className="text-slate-400 hover:text-red-500">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Styling Controls */}
                                <div className="grid grid-cols-2 gap-2 mb-3">
                                    {/* Font Family */}
                                    <select
                                        value={field.fontFamily}
                                        onChange={(e) => updateField(field.id, { fontFamily: e.target.value })}
                                        className="col-span-2 px-2 py-1 bg-white border border-slate-300 rounded text-xs"
                                    >
                                        <option value="Helvetica">Helvetica (Sans)</option>
                                        <option value="Times">Times Roman (Serif)</option>
                                        <option value="Courier">Courier (Mono)</option>
                                    </select>

                                    {/* Font Size & Weight */}
                                    <div className="flex items-center bg-white border border-slate-300 rounded px-2">
                                        <span className="text-[10px] text-slate-400 mr-1">Sz</span>
                                        <input
                                            type="number" min="6" max="72"
                                            value={field.fontSize}
                                            onChange={(e) => updateField(field.id, { fontSize: e.target.value })}
                                            className="w-full text-xs outline-none"
                                        />
                                    </div>
                                    <div className="flex gap-1">
                                        <button
                                            onClick={() => updateField(field.id, { isBold: !field.isBold })}
                                            className={`flex-1 flex justify-center items-center rounded border ${field.isBold ? 'bg-slate-800 text-white border-slate-800' : 'bg-white border-slate-300 text-slate-600'}`}
                                        >
                                            <Bold className="w-3 h-3" />
                                        </button>
                                        <button
                                            onClick={() => updateField(field.id, { isItalic: !field.isItalic })}
                                            className={`flex-1 flex justify-center items-center rounded border ${field.isItalic ? 'bg-slate-800 text-white border-slate-800' : 'bg-white border-slate-300 text-slate-600'}`}
                                        >
                                            <Italic className="w-3 h-3" />
                                        </button>
                                    </div>
                                </div>

                                {/* Preview Text */}
                                <textarea
                                    value={field.value}
                                    onChange={(e) => updateField(field.id, { value: e.target.value })}
                                    className="w-full bg-white border border-slate-300 rounded p-2 text-xs h-16 resize-none"
                                    placeholder="Enter text..."
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Panel: Interactive Canvas */}
                <div className="bg-slate-100 rounded-2xl p-8 flex justify-center overflow-auto border border-slate-200 relative h-full">
                    {!templateFile ? (
                        <div className="flex flex-col items-center justify-center text-slate-400 m-auto">
                            <Upload className="w-16 h-16 mb-4 opacity-30" />
                            <p className="font-medium">Please Upload a Letterhead PDF</p>
                        </div>
                    ) : (
                        <div className="relative shadow-xl origin-top h-fit bg-white" ref={previewContainerRef}>
                            <Document
                                file={templateFile}
                                loading={<div className="p-10">Loading PDF...</div>}
                            >
                                <Page
                                    pageNumber={1}
                                    width={650}
                                    renderTextLayer={false}
                                    renderAnnotationLayer={false}
                                />
                            </Document>

                            {fields.map((field) => (
                                <Rnd
                                    key={field.id}
                                    bounds="parent"
                                    size={{ width: field.width, height: field.height }}
                                    position={{ x: field.x, y: field.y }}
                                    onDragStop={(e, d) => updateField(field.id, { x: d.x, y: d.y })}
                                    onResizeStop={(e, dir, ref, delta, pos) => {
                                        updateField(field.id, {
                                            width: parseInt(ref.style.width),
                                            height: parseInt(ref.style.height),
                                            ...pos
                                        });
                                    }}
                                    dragHandleClassName="drag-handle"
                                    className="z-10 group"
                                    minWidth={100} minHeight={50}
                                >
                                    <div className="w-full h-full bg-transparent group-hover:bg-blue-50/10 border border-transparent group-hover:border-blue-300/50 rounded flex flex-col transition-all">
                                        {/* Handle (Visible on Hover Only for cleaner look, or always visible opacity?) */}
                                        <div className="drag-handle h-5 bg-blue-100/80 opacity-0 group-hover:opacity-100 flex items-center justify-between px-2 cursor-move flex-shrink-0 transition-opacity rounded-t">
                                            <span className="text-[9px] font-bold text-blue-700 truncate">{field.label}</span>
                                            <GripHorizontal className="w-3 h-3 text-blue-500" />
                                        </div>

                                        {/* Direct Input with Visual Styles */}
                                        <textarea
                                            value={field.value}
                                            onChange={(e) => updateField(field.id, { value: e.target.value })}
                                            className={`w-full h-full p-1 bg-transparent resize-none outline-none leading-normal
                                                ${getCssFont(field.fontFamily)} 
                                                ${field.isBold ? 'font-bold' : ''} 
                                                ${field.isItalic ? 'italic' : ''}
                                            `}
                                            style={{ fontSize: `${field.fontSize}px` }}
                                            placeholder="Type here..."
                                            onMouseDown={(e) => e.stopPropagation()}
                                        />
                                    </div>
                                    {/* Border indicator on focusing textarea handled by CSS outline-none usually, we rely on hover border */}
                                </Rnd>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VisualReports;
