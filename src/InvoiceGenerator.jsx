import React, { useState, useRef } from "react";
import "./InvoiceGenerator.css";
import {
  Download,
  Mail,
  RotateCcw,
  Plus,
  Trash2,
  Upload,
  Building2,
  User,
  DollarSign,
  FileText,
  Settings,
  Copy,
  Check,
  AlertCircle,
} from "lucide-react";
import html2pdf from "html2pdf.js";

export default function InvoiceGenerator() {
  const [logoImage, setLogoImage] = useState(null);
  const [dragPosition, setDragPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);
  const invoiceRef = useRef(null);
  const fileInputRef = useRef(null);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [sendingEmail, setSendingEmail] = useState(false);

  const [invoice, setInvoice] = useState({
    companyName: "Your Company Name",
    companyEmail: "info@company.com",
    companyPhone: "+1 (555) 123-4567",
    companyWebsite: "www.company.com",
    companyTax: "TAX ID: 12-3456789",
    invoiceNumber: "INV-2025-001",
    invoiceDate: new Date().toISOString().split("T")[0],
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0],
    clientName: "Client Name",
    clientCompany: "Client Company",
    clientEmail: "client@example.com",
    clientPhone: "+1 (555) 987-6543",
    clientAddress: "123 Client Street, City, State 12345",
    items: [
      { id: 1, description: "Professional Services", quantity: 1, rate: 1500 },
    ],
    notes: "Thank you for your business! We appreciate your partnership.",
    paymentTerms: "Net 30",
    taxRate: 10,
    currency: "USD",
  });

  const [animatingItem, setAnimatingItem] = useState(null);
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const showToast = (message, type = "success") => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => setToastMessage(""), 3000);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setInvoice((prev) => ({ ...prev, [name]: value }));
  };

  const handleItemChange = (id, field, value) => {
    setInvoice((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const addItem = () => {
    const newId = Math.max(...invoice.items.map((i) => i.id), 0) + 1;
    setInvoice((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { id: newId, description: "", quantity: 1, rate: 0 },
      ],
    }));
  };

  const removeItem = (id) => {
    if (invoice.items.length === 1) {
      showToast("Invoice must have at least one item", "error");
      return;
    }
    setAnimatingItem(id);
    setTimeout(() => {
      setInvoice((prev) => ({
        ...prev,
        items: prev.items.filter((item) => item.id !== id),
      }));
      setAnimatingItem(null);
    }, 300);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setLogoImage(event.target.result);
        showToast("Logo uploaded successfully!");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleMouseDown = () => {
    setIsDragging(true);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !containerRef.current) return;

    const container = containerRef.current;
    const rect = container.getBoundingClientRect();
    const newPosition = ((e.clientX - rect.left) / rect.width) * 100;

    if (newPosition > 30 && newPosition < 70) {
      setDragPosition(newPosition);
    }
  };

  React.useEffect(() => {
    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      return () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [isDragging]);

  const calculateSubtotal = () => {
    return invoice.items.reduce(
      (sum, item) => sum + item.quantity * item.rate,
      0
    );
  };

  const subtotal = calculateSubtotal();
  const tax = (subtotal * invoice.taxRate) / 100;
  const total = subtotal + tax;

  const getCurrencySymbol = () => {
    const symbols = { USD: "$", EUR: "€", GBP: "£", INR: "₹" };
    return symbols[invoice.currency] || "$";
  };

  const generatePDFBlob = () => {
    return new Promise((resolve) => {
      const element = invoiceRef.current;
      const opt = {
        margin: 8,
        filename: `${invoice.invoiceNumber}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      };

      html2pdf()
        .set(opt)
        .from(element)
        .output("blob")
        .then((blob) => {
          resolve(blob);
        })
        .catch((error) => {
          console.error("PDF generation error:", error);
          resolve(null);
        });
    });
  };

  const handleDownloadPDF = async () => {
    setDownloadingPDF(true);
    try {
      const element = invoiceRef.current;
      const opt = {
        margin: 8,
        filename: `${invoice.invoiceNumber}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      };
      html2pdf().set(opt).from(element).save();
      showToast("PDF downloaded successfully!");
      setTimeout(() => setDownloadingPDF(false), 1000);
    } catch (error) {
      console.error("PDF download error:", error);
      showToast("Failed to download PDF", "error");
      setDownloadingPDF(false);
    }
  };

  const handleSendEmail = async () => {
    if (!invoice.clientEmail) {
      showToast("Please enter client email address", "error");
      return;
    }

    setSendingEmail(true);
    showToast("Generating PDF and opening Gmail...");

    try {
      // Generate PDF blob
      const pdfBlob = await generatePDFBlob();

      if (!pdfBlob) {
        showToast("Failed to generate PDF", "error");
        setSendingEmail(false);
        return;
      }

      // Create a temporary URL for the PDF
      const pdfUrl = URL.createObjectURL(pdfBlob);

      const subject = `Invoice ${invoice.invoiceNumber}`;
      const body = `Hello ${
        invoice.clientName
      },\n\nI'm sending you the invoice for your recent purchase.\n\nInvoice Number: ${
        invoice.invoiceNumber
      }\nTotal Amount: ${getCurrencySymbol()}${total.toFixed(
        2
      )}\nDue Date: ${new Date(
        invoice.dueDate
      ).toLocaleDateString()}\n\nThe invoice is attached to this email.\n\nPlease let me know if you have any questions.\n\nBest regards,\n${
        invoice.companyName
      }`;

      // Open Gmail with pre-filled subject and body
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
        invoice.clientEmail
      )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      window.open(gmailUrl, "_blank");

      // Store the PDF for potential attachment (Note: Gmail API would be needed for true attachment)
      // For now, we'll copy the download link to clipboard
      setTimeout(() => {
        // Create download instruction in clipboard
        const downloadLink = `Download your invoice before sending:\n${pdfUrl}`;
        navigator.clipboard.writeText(pdfUrl);
        showToast(
          "Gmail opened! PDF link copied - you can manually attach it or download and attach."
        );

        // Clean up the object URL after a delay
        setTimeout(() => {
          URL.revokeObjectURL(pdfUrl);
        }, 5000);
      }, 500);
    } catch (error) {
      console.error("Error:", error);
      showToast("Failed to prepare email", "error");
    } finally {
      setSendingEmail(false);
    }
  };

  const handleReset = () => {
    if (
      window.confirm(
        "Are you sure you want to reset the form? This cannot be undone."
      )
    ) {
      setInvoice({
        companyName: "Your Company Name",
        companyEmail: "info@company.com",
        companyPhone: "+1 (555) 123-4567",
        companyWebsite: "www.company.com",
        companyTax: "TAX ID: 12-3456789",
        invoiceNumber: "INV-2025-001",
        invoiceDate: new Date().toISOString().split("T")[0],
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0],
        clientName: "Client Name",
        clientCompany: "Client Company",
        clientEmail: "client@example.com",
        clientPhone: "+1 (555) 987-6543",
        clientAddress: "123 Client Street, City, State 12345",
        items: [
          {
            id: 1,
            description: "Professional Services",
            quantity: 1,
            rate: 1500,
          },
        ],
        notes: "Thank you for your business! We appreciate your partnership.",
        paymentTerms: "Net 30",
        taxRate: 10,
        currency: "USD",
      });
      setLogoImage(null);
      showToast("Form reset successfully");
    }
  };

  const copyInvoiceNumber = () => {
    navigator.clipboard.writeText(invoice.invoiceNumber);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
    showToast("Invoice number copied!");
  };

  return (
    <div className="invoice-generator-wrapper">
      {toastMessage && (
        <div className={`toast toast-${toastType}`}>
          <div className="toast-content">
            {toastType === "success" ? (
              <Check size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <div
        className="generator-container"
        ref={containerRef}
        onMouseMove={handleMouseMove}
      >
        {/* Left Panel - Form */}
        <div className="form-panel" style={{ width: `${dragPosition}%` }}>
          <div className="form-scroll">
            {/* Company Section */}
            <div className="form-section fade-in">
              <div className="section-header">
                <div className="section-header-icon">
                  <Building2 size={18} />
                </div>
                <h2 className="section-title">Company Details</h2>
              </div>

              <div className="logo-upload">
                <label htmlFor="logo-input" className="logo-label">
                  {logoImage ? (
                    <img
                      src={logoImage}
                      alt="Company Logo"
                      className="logo-preview"
                    />
                  ) : (
                    <div className="logo-placeholder">
                      <Upload size={24} />
                      <span>Upload Logo</span>
                    </div>
                  )}
                </label>
                <input
                  ref={fileInputRef}
                  id="logo-input"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden-input"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Company Name *</label>
                  <input
                    type="text"
                    name="companyName"
                    value={invoice.companyName}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    name="companyEmail"
                    value={invoice.companyEmail}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    type="tel"
                    name="companyPhone"
                    value={invoice.companyPhone}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Website</label>
                  <input
                    type="text"
                    name="companyWebsite"
                    value={invoice.companyWebsite}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-group">
                  <label>Tax ID</label>
                  <input
                    type="text"
                    name="companyTax"
                    value={invoice.companyTax}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </div>

            {/* Invoice Details Section */}
            <div className="form-section fade-in">
              <div className="section-header">
                <div className="section-header-icon">
                  <FileText size={18} />
                </div>
                <h2 className="section-title">Invoice Details</h2>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Invoice Number *</label>
                  <div className="input-with-button">
                    <input
                      type="text"
                      name="invoiceNumber"
                      value={invoice.invoiceNumber}
                      onChange={handleInputChange}
                      required
                    />
                    <button
                      className="copy-btn"
                      onClick={copyInvoiceNumber}
                      title="Copy invoice number"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                  {copySuccess && <span className="success-text">Copied!</span>}
                </div>
                <div className="form-group">
                  <label>Currency</label>
                  <select
                    name="currency"
                    value={invoice.currency}
                    onChange={handleInputChange}
                    className="form-select"
                  >
                    <option>USD</option>
                    <option>EUR</option>
                    <option>GBP</option>
                    <option>INR</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Invoice Date *</label>
                  <input
                    type="date"
                    name="invoiceDate"
                    value={invoice.invoiceDate}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Due Date *</label>
                  <input
                    type="date"
                    name="dueDate"
                    value={invoice.dueDate}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Payment Terms</label>
                  <select
                    name="paymentTerms"
                    value={invoice.paymentTerms}
                    onChange={handleInputChange}
                    className="form-select"
                  >
                    <option>Net 15</option>
                    <option>Net 30</option>
                    <option>Net 45</option>
                    <option>Due on Receipt</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Client Section */}
            <div className="form-section fade-in">
              <div className="section-header">
                <div className="section-header-icon">
                  <User size={18} />
                </div>
                <h2 className="section-title">Client Information</h2>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Client Name *</label>
                  <input
                    type="text"
                    name="clientName"
                    value={invoice.clientName}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Company</label>
                  <input
                    type="text"
                    name="clientCompany"
                    value={invoice.clientCompany}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    name="clientEmail"
                    value={invoice.clientEmail}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    type="tel"
                    name="clientPhone"
                    value={invoice.clientPhone}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Address</label>
                  <textarea
                    name="clientAddress"
                    value={invoice.clientAddress}
                    onChange={handleInputChange}
                    rows="2"
                  ></textarea>
                </div>
              </div>
            </div>

            {/* Line Items Section */}
            <div className="form-section fade-in">
              <div className="section-header">
                <div className="section-header-icon">
                  <DollarSign size={18} />
                </div>
                <h2 className="section-title">Line Items</h2>
              </div>

              <div className="items-form">
                {invoice.items.map((item) => (
                  <div
                    key={item.id}
                    className={`item-row ${
                      animatingItem === item.id ? "removing" : ""
                    }`}
                  >
                    <div className="form-group flex-grow">
                      <label>Description</label>
                      <input
                        type="text"
                        placeholder="Service or product"
                        value={item.description}
                        onChange={(e) =>
                          handleItemChange(
                            item.id,
                            "description",
                            e.target.value
                          )
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label>Qty</label>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) =>
                          handleItemChange(
                            item.id,
                            "quantity",
                            parseInt(e.target.value) || 1
                          )
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label>Rate</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.rate}
                        onChange={(e) =>
                          handleItemChange(
                            item.id,
                            "rate",
                            parseFloat(e.target.value) || 0
                          )
                        }
                      />
                    </div>
                    <button
                      className="remove-item-btn"
                      onClick={() => removeItem(item.id)}
                      title="Remove item"
                      disabled={invoice.items.length === 1}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>

              <button className="add-item-btn" onClick={addItem}>
                <Plus size={16} />
                Add Item
              </button>
            </div>

            {/* Additional Details Section */}
            <div className="form-section fade-in">
              <div className="section-header">
                <div className="section-header-icon">
                  <Settings size={18} />
                </div>
                <h2 className="section-title">Additional Details</h2>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Tax Rate (%)</label>
                  <input
                    type="number"
                    name="taxRate"
                    min="0"
                    max="100"
                    step="0.01"
                    value={invoice.taxRate}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Notes & Terms</label>
                  <textarea
                    name="notes"
                    value={invoice.notes}
                    onChange={handleInputChange}
                    rows="3"
                    placeholder="Add payment terms, special instructions..."
                  ></textarea>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="form-actions">
              <button
                className={`btn btn-primary ${downloadingPDF ? "loading" : ""}`}
                onClick={handleDownloadPDF}
                disabled={downloadingPDF}
              >
                <Download size={16} />
                {downloadingPDF ? "Generating..." : "Download PDF"}
              </button>
              <button
                className={`btn btn-secondary ${sendingEmail ? "loading" : ""}`}
                onClick={handleSendEmail}
                disabled={sendingEmail}
              >
                <Mail size={16} />
                {sendingEmail ? "Preparing..." : "Send via Gmail"}
              </button>
              <button className="btn btn-outline" onClick={handleReset}>
                <RotateCcw size={16} />
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div
          className="divider"
          onMouseDown={handleMouseDown}
          title="Drag to resize"
        ></div>

        {/* Right Panel - Preview */}
        <div
          className="preview-panel"
          style={{ width: `${100 - dragPosition}%` }}
        >
          <div className="preview-scroll">
            <div ref={invoiceRef} className="invoice-preview slide-in">
              {/* Header Section */}
              <div className="invoice-header-section">
                <div className="invoice-header-top">
                  <div className="company-logo-section">
                    {logoImage && (
                      <img
                        src={logoImage}
                        alt="Logo"
                        className="invoice-logo"
                      />
                    )}
                    <div className="company-header-info">
                      <h1 className="company-name">{invoice.companyName}</h1>
                      <p className="company-header-detail">
                        {invoice.companyEmail}
                      </p>
                      <p className="company-header-detail">
                        {invoice.companyPhone}
                      </p>
                      <p className="company-header-detail">
                        {invoice.companyWebsite}
                      </p>
                    </div>
                  </div>
                  <div className="invoice-number-box">
                    <div className="invoice-number-label">INVOICE</div>
                    <div className="invoice-number-value">
                      {invoice.invoiceNumber}
                    </div>
                  </div>
                </div>
              </div>

              <div className="invoice-divider"></div>

              {/* Invoice Details & Dates */}
              <div className="invoice-details-section">
                <div className="details-group">
                  <div className="detail-item">
                    <span className="detail-label">Issue Date</span>
                    <span className="detail-value">
                      {new Date(invoice.invoiceDate).toLocaleDateString(
                        "en-US",
                        { year: "numeric", month: "long", day: "numeric" }
                      )}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Due Date</span>
                    <span className="detail-value">
                      {new Date(invoice.dueDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Terms</span>
                    <span className="detail-value">{invoice.paymentTerms}</span>
                  </div>
                </div>
              </div>

              {/* Bill From / Bill To */}
              <div className="invoice-parties">
                <div className="party-section">
                  <h4 className="party-title">FROM</h4>
                  <div className="party-content">
                    <p className="party-name">{invoice.companyName}</p>
                    <p className="party-detail">{invoice.companyEmail}</p>
                    <p className="party-detail">{invoice.companyPhone}</p>
                    <p className="party-detail">{invoice.companyTax}</p>
                  </div>
                </div>
                <div className="party-section">
                  <h4 className="party-title">BILL TO</h4>
                  <div className="party-content">
                    <p className="party-name">{invoice.clientName}</p>
                    {invoice.clientCompany && (
                      <p className="party-company">{invoice.clientCompany}</p>
                    )}
                    {invoice.clientEmail && (
                      <p className="party-detail">{invoice.clientEmail}</p>
                    )}
                    {invoice.clientPhone && (
                      <p className="party-detail">{invoice.clientPhone}</p>
                    )}
                    {invoice.clientAddress && (
                      <p className="party-detail">{invoice.clientAddress}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <table className="items-table">
                <thead>
                  <tr>
                    <th className="col-description">Description</th>
                    <th className="col-quantity">Qty</th>
                    <th className="col-rate">Rate</th>
                    <th className="col-amount">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, index) => (
                    <tr key={item.id}>
                      <td className="col-description">{item.description}</td>
                      <td className="col-quantity">{item.quantity}</td>
                      <td className="col-rate">
                        {getCurrencySymbol()}
                        {item.rate.toFixed(2)}
                      </td>
                      <td className="col-amount">
                        {getCurrencySymbol()}
                        {(item.quantity * item.rate).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals Section */}
              <div className="invoice-totals-wrapper">
                <div className="invoice-totals-section">
                  <div className="totals-container">
                    <div className="totals-row">
                      <span className="totals-label">Subtotal</span>
                      <span className="totals-value">
                        {getCurrencySymbol()}
                        {subtotal.toFixed(2)}
                      </span>
                    </div>
                    <div className="totals-row">
                      <span className="totals-label">
                        Tax ({invoice.taxRate}%)
                      </span>
                      <span className="totals-value">
                        {getCurrencySymbol()}
                        {tax.toFixed(2)}
                      </span>
                    </div>
                    <div className="totals-row grand-total">
                      <span className="totals-label">Total Due</span>
                      <span className="totals-value">
                        {getCurrencySymbol()}
                        {total.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes Section - Only if notes exist */}
              {invoice.notes && (
                <div className="invoice-notes-section">
                  <h4 className="notes-title">Notes & Terms</h4>
                  <p className="notes-content">{invoice.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
