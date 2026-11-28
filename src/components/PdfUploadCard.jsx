import { useRef, useState } from 'react';
import { ExternalLink, FileText, Trash2, UploadCloud } from 'lucide-react';
import { quizApi } from '../api/index.js';
import { getErrorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import Button from './ui/Button.jsx';

export default function PdfUploadCard({ quiz, onChange }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0] || null;
    if (selected && selected.type !== 'application/pdf') {
      toast.error('Please choose a PDF file.');
      event.target.value = '';
      setFile(null);
      return;
    }
    if (selected && selected.size > 10 * 1024 * 1024) {
      toast.error('The PDF must be 10 MB or smaller.');
      event.target.value = '';
      setFile(null);
      return;
    }
    setFile(selected);
  };

  const upload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const response = await quizApi.uploadPdf(quiz.id, file);
      onChange(response.data.data.quiz);
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      toast.success('PDF attached to this quiz.', { title: 'Uploaded' });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to upload the PDF.'));
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    setRemoving(true);
    try {
      const response = await quizApi.removePdf(quiz.id);
      onChange(response.data.data.quiz);
      toast.success('PDF removed from this quiz.', { title: 'Removed' });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Unable to remove the PDF.'));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-ink-200/80 bg-white p-5 shadow-card">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <FileText className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-ink-900">Quiz PDF</h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Attach a PDF version of this quiz for students to open from the instructions page. Use
            automatic question extraction above to create questions from the same document.
          </p>

          {quiz.pdfUrl ? (
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-ink-100 bg-ink-50/60 px-3 py-2.5">
              <FileText className="h-4 w-4 shrink-0 text-ink-400" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-ink-800">
                  {quiz.pdfOriginalName || 'Quiz PDF'}
                </p>
                {quiz.pdfUploadedAt ? (
                  <p className="text-[11px] text-ink-400">
                    Uploaded {new Date(quiz.pdfUploadedAt).toLocaleString()}
                  </p>
                ) : null}
              </div>
              <a
                href={quiz.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                Open
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <Button
                size="sm"
                variant="ghost"
                icon={Trash2}
                loading={removing}
                onClick={remove}
                className="text-rose-600 hover:bg-rose-50"
              >
                Remove
              </Button>
            </div>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="block max-w-full flex-1 cursor-pointer rounded-lg border border-ink-200 bg-white px-3 py-2 text-xs text-ink-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-brand-700"
            />
            <Button
              size="sm"
              icon={UploadCloud}
              loading={uploading}
              disabled={!file}
              onClick={upload}
            >
              {quiz.pdfUrl ? 'Replace PDF' : 'Upload PDF'}
            </Button>
          </div>
          <p className="mt-2 text-[11px] text-ink-400">PDF only, up to 10 MB.</p>
        </div>
      </div>
    </div>
  );
}
