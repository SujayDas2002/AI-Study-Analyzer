import { useState, useEffect, useRef } from 'react';
import { Upload, FileText, Trash2, CheckCircle, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { documents as docsApi } from '../api';
import { useDocument } from '../context/DocumentContext';

export default function UploadPage() {
  const { activeDoc, setActiveDoc } = useDocument();
  const [docList, setDocList] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const fileRef = useRef();
  const pollingRef = useRef({});

  useEffect(() => {
    fetchDocs();
    return () => Object.values(pollingRef.current).forEach(clearInterval);
  }, []);

  async function fetchDocs() {
    try {
      const { data } = await docsApi.list();
      setDocList(data);
      // Poll any still-processing docs
      data.filter((d) => d.status === 'processing').forEach((d) => startPolling(d._id));
    } catch {
      setError('Failed to load documents');
    }
  }

  function startPolling(id) {
    if (pollingRef.current[id]) return;
    pollingRef.current[id] = setInterval(async () => {
      try {
        const { data } = await docsApi.status(id);
        if (data.status !== 'processing') {
          clearInterval(pollingRef.current[id]);
          delete pollingRef.current[id];
          setDocList((prev) => prev.map((d) => (d._id === id ? { ...d, ...data } : d)));
        }
      } catch {}
    }, 2500);
  }

  async function handleFile(file) {
    if (!file || file.type !== 'application/pdf') {
      setError('Please upload a PDF file');
      return;
    }
    setError('');
    setUploading(true);
    setUploadProgress(0);
    try {
      const form = new FormData();
      form.append('pdf', file);
      const { data } = await docsApi.upload(form, setUploadProgress);
      const placeholder = {
        _id: data.documentId,
        name: file.name.replace(/\.pdf$/i, ''),
        originalName: file.name,
        size: file.size,
        status: 'processing',
        createdAt: new Date().toISOString(),
      };
      setDocList((prev) => [placeholder, ...prev]);
      startPolling(data.documentId);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }

  async function handleDelete(id, e) {
    e.stopPropagation();
    try {
      await docsApi.delete(id);
      setDocList((prev) => prev.filter((d) => d._id !== id));
      if (activeDoc?._id === id) setActiveDoc(null);
    } catch {
      setError('Delete failed');
    }
  }

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const statusIcon = (status) => {
    if (status === 'ready') return <CheckCircle size={14} className="text-green-400" />;
    if (status === 'error') return <AlertCircle size={14} className="text-red-400" />;
    return <Loader2 size={14} className="animate-spin text-brand-400" />;
  };

  const statusLabel = { ready: 'Ready', processing: 'Processing…', error: 'Error' };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Study Materials</h1>
        <p className="text-slate-400 text-sm mt-1">Upload PDFs to start studying with AI</p>
      </div>

      {/* Drop zone */}
      <div
        className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-colors ${
          dragging ? 'border-brand-500 bg-brand-500/10' : 'border-slate-700 hover:border-slate-500'
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => fileRef.current?.click()}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".pdf"
          className="hidden"
          onChange={(e) => handleFile(e.target.files[0])}
        />
        {uploading ? (
          <div className="space-y-3">
            <Loader2 className="mx-auto animate-spin text-brand-400" size={36} />
            <p className="text-slate-300 text-sm">Uploading… {uploadProgress}%</p>
            <div className="bg-slate-800 rounded-full h-1.5 max-w-xs mx-auto">
              <div
                className="bg-brand-500 h-1.5 rounded-full transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        ) : (
          <>
            <Upload className="mx-auto text-slate-500 mb-3" size={36} />
            <p className="text-slate-300 font-medium">Drop PDF here or click to browse</p>
            <p className="text-slate-500 text-xs mt-1">Max 25 MB</p>
          </>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-400 text-sm bg-red-400/10 border border-red-400/20 rounded-lg px-4 py-3">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Document list */}
      {docList.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Your Documents</h2>
          {docList.map((doc) => (
            <div
              key={doc._id}
              onClick={() => doc.status === 'ready' && setActiveDoc(doc)}
              className={`card flex items-center gap-3 cursor-pointer transition-all ${
                activeDoc?._id === doc._id
                  ? 'border-brand-500 bg-brand-500/5'
                  : doc.status === 'ready'
                  ? 'hover:border-slate-600'
                  : 'opacity-60 cursor-default'
              }`}
            >
              <div className="w-9 h-9 bg-slate-800 rounded-lg flex items-center justify-center flex-shrink-0">
                <FileText size={18} className="text-brand-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-slate-100 text-sm font-medium truncate">{doc.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  {statusIcon(doc.status)}
                  <span className="text-xs text-slate-500">{statusLabel[doc.status]}</span>
                  {doc.pageCount > 0 && (
                    <span className="text-xs text-slate-600">· {doc.pageCount} pages</span>
                  )}
                  <span className="text-xs text-slate-600">
                    · {(doc.size / 1024).toFixed(0)} KB
                  </span>
                </div>
              </div>
              {activeDoc?._id === doc._id && (
                <span className="badge bg-brand-600/20 text-brand-400 text-xs">Active</span>
              )}
              <button
                onClick={(e) => handleDelete(doc._id, e)}
                className="text-slate-600 hover:text-red-400 transition-colors p-1"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {docList.length === 0 && !uploading && (
        <p className="text-center text-slate-600 text-sm py-6">No documents yet — upload your first PDF above.</p>
      )}
    </div>
  );
}
