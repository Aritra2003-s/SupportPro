import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { UploadCloud, X, FileText, Loader2 } from 'lucide-react';
import { uploadFiles } from '@/api/uploadApi';
import { cn } from '@/lib/utils';

export default function FileUploader({
  attachments = [],
  onChange,
  maxFiles = 5,
  ticketId = null,
}) {
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback(
    async (acceptedFiles) => {
      if (acceptedFiles.length === 0) return;
      if (attachments.length + acceptedFiles.length > maxFiles) {
        toast.error(`Maximum ${maxFiles} files allowed.`);
        return;
      }

      setUploading(true);
      try {
        const { data } = await uploadFiles(acceptedFiles, ticketId);
        const uploaded = data.data?.attachments || [];
        onChange([...attachments, ...uploaded]);
        toast.success(`${uploaded.length} file(s) uploaded`);
      } catch (err) {
        toast.error(err.message || 'File upload failed');
      } finally {
        setUploading(false);
      }
    },
    [attachments, maxFiles, onChange, ticketId]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: 5 * 1024 * 1024,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif'],
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
        '.docx',
      ],
    },
    onDropRejected: () => {
      toast.error('Invalid file. Max 5MB (jpg, png, gif, pdf, doc, docx).');
    },
  });

  const handleRemove = (id) => {
    onChange(attachments.filter((item) => item._id !== id));
  };

  return (
    <div className="space-y-3">
      <div
        {...getRootProps()}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-5 text-center transition-colors',
          isDragActive
            ? 'border-primary bg-primary/10'
            : 'border-border hover:border-primary/50 hover:bg-accent/40'
        )}
      >
        <input {...getInputProps()} />
        {uploading ? (
          <div className="flex items-center gap-2 text-sm text-primary">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Uploading files...</span>
          </div>
        ) : (
          <>
            <UploadCloud className="mb-2 h-7 w-7 text-muted-foreground" />
            <p className="text-sm font-medium">
              Drag & drop files here, or click to browse
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              PNG, JPG, GIF, PDF, DOC, DOCX up to 5MB (max {maxFiles} files)
            </p>
          </>
        )}
      </div>

      {attachments.length > 0 && (
        <ul className="space-y-2">
          {attachments.map((file) => (
            <li
              key={file._id}
              className="flex items-center justify-between rounded-md border border-border bg-muted/50 px-3 py-2 text-sm text-foreground"
            >
              <div className="flex items-center gap-2 truncate">
                <FileText className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate font-medium">{file.fileName}</span>
                <span className="text-xs text-muted-foreground">
                  ({Math.round((file.fileSize || 0) / 1024)} KB)
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(file._id)}
                className="ml-2 text-muted-foreground hover:text-destructive"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
